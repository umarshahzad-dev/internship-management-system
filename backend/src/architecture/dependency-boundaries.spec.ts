import { readdirSync, readFileSync } from 'node:fs'
import { dirname, isAbsolute, relative, resolve } from 'node:path'
import * as ts from 'typescript'
import { describe, expect, it } from 'vitest'

const sourceRoot = resolve(process.cwd(), 'src')
const existingNestCoupledUserUseCases = [
  'application/use-cases/user/create-user.use-case.ts -> @nestjs/common',
  'application/use-cases/user/get-user.use-case.ts -> @nestjs/common',
  'application/use-cases/user/import-users.use-case.ts -> @nestjs/common',
  'application/use-cases/user/list-users.use-case.ts -> @nestjs/common',
  'application/use-cases/user/update-user.use-case.ts -> @nestjs/common',
  'application/use-cases/user/upload-profile-photo.use-case.ts -> @nestjs/common',
]

function getProductionSourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = resolve(directory, entry.name)

    if (entry.isDirectory()) {
      return getProductionSourceFiles(entryPath)
    }

    if (
      entry.isFile() &&
      entry.name.endsWith('.ts') &&
      !entry.name.endsWith('.spec.ts') &&
      !entry.name.endsWith('.test.ts')
    ) {
      return [entryPath]
    }

    return []
  })
}

function getModuleSpecifiers(filePath: string): string[] {
  const source = readFileSync(filePath, 'utf8')
  const syntaxTree = ts.createSourceFile(
    filePath,
    source,
    ts.ScriptTarget.Latest,
    true,
  )
  const specifiers: string[] = []

  function visit(node: ts.Node) {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      specifiers.push(node.moduleSpecifier.text)
    }

    if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) && node.expression.text === 'require')) &&
      node.arguments.length > 0 &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      specifiers.push(node.arguments[0].text)
    }

    ts.forEachChild(node, visit)
  }

  visit(syntaxTree)
  return specifiers
}

function resolveLocalImport(filePath: string, specifier: string): string | null {
  if (specifier.startsWith('.')) {
    return resolve(dirname(filePath), specifier)
  }

  if (specifier.startsWith('src/')) {
    return resolve(sourceRoot, specifier.slice('src/'.length))
  }

  return null
}

function isInsideDirectory(filePath: string, directoryPath: string): boolean {
  const pathFromDirectory = relative(directoryPath, filePath)
  return !pathFromDirectory.startsWith('..') && !isAbsolute(pathFromDirectory)
}

function findForbiddenDependencies(
  layer: 'domain' | 'application' | 'infrastructure',
  forbiddenDirectories: string[],
  forbiddenPackages: RegExp[],
): string[] {
  const layerDirectory = resolve(sourceRoot, layer)
  const files = getProductionSourceFiles(layerDirectory)

  return files.flatMap((filePath) =>
    getModuleSpecifiers(filePath).flatMap((specifier) => {
      const localTarget = resolveLocalImport(filePath, specifier)
      const importsForbiddenDirectory =
        localTarget !== null &&
        forbiddenDirectories.some((directory) =>
          isInsideDirectory(localTarget, resolve(sourceRoot, directory)),
        )
      const importsForbiddenPackage = forbiddenPackages.some((pattern) =>
        pattern.test(specifier),
      )

      return importsForbiddenDirectory || importsForbiddenPackage
        ? [`${relative(sourceRoot, filePath)} -> ${specifier}`]
        : []
    }),
  )
}

describe('backend dependency direction', () => {
  it('recognizes a forbidden directory root and children without matching sibling directories', () => {
    const infrastructure = resolve(sourceRoot, 'infrastructure')

    expect(isInsideDirectory(infrastructure, infrastructure)).toBe(true)
    expect(isInsideDirectory(resolve(infrastructure, 'index.ts'), infrastructure)).toBe(true)
    expect(isInsideDirectory(resolve(sourceRoot, 'infrastructure-extra/index.ts'), infrastructure)).toBe(false)
    expect(isInsideDirectory(resolve(sourceRoot, 'application/index.ts'), infrastructure)).toBe(false)
  })

  it('keeps domain code independent of application, infrastructure, and framework code', () => {
    const violations = findForbiddenDependencies(
      'domain',
      ['application', 'infrastructure', 'modules'],
      [/^@nestjs\//, /^typeorm$/, /^express$/, /^fastify$/],
    )

    expect(violations).toEqual([])
  })

  it('keeps application code independent of infrastructure and Nest TypeORM adapters', () => {
    const violations = findForbiddenDependencies(
      'application',
      ['infrastructure', 'modules'],
      [/^@nestjs\/typeorm$/, /^typeorm$/],
    )

    expect(violations).toEqual([])
  })

  it('keeps infrastructure adapters independent of presentation modules', () => {
    const violations = findForbiddenDependencies(
      'infrastructure',
      ['modules'],
      [],
    )

    expect(violations).toEqual([])
  })

  it('keeps existing Nest common imports confined to the known User use cases', () => {
    const violations = getProductionSourceFiles(
      resolve(sourceRoot, 'application'),
    )
      .flatMap((filePath) =>
        getModuleSpecifiers(filePath)
          .filter((specifier) => specifier.startsWith('@nestjs/'))
          .map(
            (specifier) =>
              `${relative(sourceRoot, filePath).replaceAll('\\', '/')} -> ${specifier}`,
          ),
      )
      .sort()

    expect(violations).toEqual(existingNestCoupledUserUseCases)
  })
})
