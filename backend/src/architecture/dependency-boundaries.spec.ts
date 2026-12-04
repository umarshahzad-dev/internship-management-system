import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, isAbsolute, relative, resolve } from 'node:path'
import * as ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { DomainException } from '../domain/exceptions/domain.exception'

const sourceRoot = resolve(process.cwd(), 'src')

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
  layer: 'domain' | 'application' | 'infrastructure' | 'common',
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

const INFRASTRUCTURE_PACKAGES: RegExp[] = [
  /^@nestjs\//,
  /^typeorm$/,
  /^express$/,
  /^multer$/,
  /^fastify$/,
  /^papaparse$/,
  /^class-validator$/,
  /^class-transformer$/,
  /^argon2$/,
  /^nodemailer$/,
  /^exceljs$/,
  /^minio$/,
  /^archiver$/,
]

describe('backend dependency direction & hexagonal boundaries', () => {
  it('recognizes a forbidden directory root and children without matching sibling directories', () => {
    const infrastructure = resolve(sourceRoot, 'infrastructure')

    expect(isInsideDirectory(infrastructure, infrastructure)).toBe(true)
    expect(isInsideDirectory(resolve(infrastructure, 'index.ts'), infrastructure)).toBe(true)
    expect(isInsideDirectory(resolve(sourceRoot, 'infrastructure-extra/index.ts'), infrastructure)).toBe(false)
    expect(isInsideDirectory(resolve(sourceRoot, 'application/index.ts'), infrastructure)).toBe(false)
  })

  it('keeps domain code independent of application, infrastructure, and framework/adapter packages', () => {
    const violations = findForbiddenDependencies(
      'domain',
      ['application', 'infrastructure', 'modules'],
      INFRASTRUCTURE_PACKAGES,
    )

    expect(violations).toEqual([])
  })

  it('keeps application code independent of infrastructure, Nest/TypeORM, CSV parsers, and validation libraries', () => {
    const violations = findForbiddenDependencies(
      'application',
      ['infrastructure', 'modules'],
      INFRASTRUCTURE_PACKAGES,
    )

    expect(violations).toEqual([])
  })

  it('keeps infrastructure adapters independent of presentation modules, application services, and use cases', () => {
    const violations = findForbiddenDependencies(
      'infrastructure',
      ['modules', 'application/services', 'application/use-cases'],
      [],
    )

    expect(violations).toEqual([])
  })

  it('keeps common utilities and middleware independent of infrastructure and TypeORM', () => {
    const violations = findForbiddenDependencies(
      'common',
      ['infrastructure'],
      [/^typeorm$/, /^@nestjs\/typeorm$/],
    )

    expect(violations).toEqual([])
  })

  it('keeps DomainException in domain/exceptions free of HTTP status codes and framework imports', () => {
    const ex = new DomainException('FORBIDDEN', 'Access denied')
    expect('statusCode' in ex).toBe(false)
    const domainExceptionPath = resolve(sourceRoot, 'domain/exceptions/domain.exception.ts')
    expect(getModuleSpecifiers(domainExceptionPath)).toEqual([])
  })

  it('standardizes application ports on abstract classes without Symbol DI tokens', () => {
    const portsDirectory = resolve(sourceRoot, 'application/ports')
    const symbolPortFiles = getProductionSourceFiles(portsDirectory).filter((filePath) =>
      /\bSymbol\s*\(/.test(readFileSync(filePath, 'utf8')),
    )

    expect(symbolPortFiles).toEqual([])
  })

  it('prevents controllers and presentation services from bypassing ports to import concrete infrastructure or TypeORM directly', () => {
    const modulesDirectory = resolve(sourceRoot, 'modules')
    const nonModuleFiles = getProductionSourceFiles(modulesDirectory).filter(
      (filePath) => !filePath.endsWith('.module.ts'),
    )

    const bypassedBoundaries = nonModuleFiles.flatMap((filePath) =>
      getModuleSpecifiers(filePath).flatMap((specifier) => {
        const localTarget = resolveLocalImport(filePath, specifier)
        const importsInfrastructure =
          localTarget !== null &&
          isInsideDirectory(localTarget, resolve(sourceRoot, 'infrastructure'))
        const importsOrmDirectly =
          specifier === 'typeorm' || specifier === '@nestjs/typeorm'

        return importsInfrastructure || importsOrmDirectly
          ? [`${relative(sourceRoot, filePath)} -> ${specifier}`]
          : []
      }),
    )

    expect(bypassedBoundaries).toEqual([])
  })

  it('ensures pass-through God wrappers AcademicService and StudentService remain retired', () => {
    expect(existsSync(resolve(sourceRoot, 'modules/academic/academic.service.ts'))).toBe(false)
    expect(existsSync(resolve(sourceRoot, 'modules/student/student.service.ts'))).toBe(false)
  })
})
