import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import * as ts from 'typescript'
import { describe, expect, it } from 'vitest'

const sourceRoot = resolve(process.cwd(), 'src')
const domainRoot = resolve(sourceRoot, 'domain')
const sharedDomainException = resolve(
  sourceRoot,
  'common/exceptions/domain.exception.ts',
)

function getDomainSourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = resolve(directory, entry.name)

    if (entry.isDirectory()) return getDomainSourceFiles(entryPath)
    if (!entry.isFile()) return []

    const isTypeScript = entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')
    const isDeclaration = entry.name.endsWith('.d.ts')
    const isTest = entry.name.endsWith('.spec.ts') || entry.name.endsWith('.spec.tsx')

    return isTypeScript && !isDeclaration && !isTest ? [entryPath] : []
  })
}

function getStaticModuleSpecifiers(filePath: string): string[] {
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

    ts.forEachChild(node, visit)
  }

  visit(syntaxTree)
  return specifiers
}

function resolveRelativeImport(filePath: string, specifier: string): string | null {
  if (!specifier.startsWith('.')) return null

  const target = resolve(dirname(filePath), specifier)
  const candidates = [target, `${target}.ts`, `${target}.tsx`, resolve(target, 'index.ts')]
  return candidates.find(existsSync) ?? null
}

const domainFiles = getDomainSourceFiles(domainRoot)

describe('domain dependency boundary', () => {
  it('keeps domain imports within the domain and the shared domain exception', () => {
    const outwardImports = domainFiles.flatMap((filePath) =>
      getStaticModuleSpecifiers(filePath).flatMap((specifier) => {
        if (!specifier.startsWith('.')) {
          return [`${relative(sourceRoot, filePath)} -> ${specifier}`]
        }

        const target = resolveRelativeImport(filePath, specifier)
        if (!target) return []

        const isDomainTarget =
          target === domainRoot ||
          (!relative(domainRoot, target).startsWith('..') &&
            !relative(domainRoot, target).startsWith('/'))
        if (isDomainTarget || target === sharedDomainException) return []

        return [`${relative(sourceRoot, filePath)} -> ${specifier}`]
      }),
    )

    expect(domainFiles.length).toBeGreaterThan(0)
    expect(outwardImports).toEqual([])
  })
})
