/// <reference types="node" />

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import * as ts from 'typescript'
import { describe, expect, it } from 'vitest'

const sourceRoot = resolve(process.cwd(), 'src')
const httpMethods = new Set(['delete', 'get', 'patch', 'post', 'put', 'request'])
const httpClientNames = new Set(['api', 'axios', 'publicApi', 'studentApi'])

function getProductionFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = resolve(directory, entry.name)

    if (entry.isDirectory()) return getProductionFiles(entryPath)
    if (!entry.isFile()) return []

    const isTypeScript = entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')
    const isDeclaration = entry.name.endsWith('.d.ts')
    const isTest = entry.name.endsWith('.test.ts') || entry.name.endsWith('.test.tsx')
    const isSpec = entry.name.endsWith('.spec.ts') || entry.name.endsWith('.spec.tsx')

    return isTypeScript && !isDeclaration && !isTest && !isSpec
      ? [entryPath]
      : []
  })
}

function getDirectHttpCalls(filePath: string): string[] {
  const source = readFileSync(filePath, 'utf8')
  const syntaxTree = ts.createSourceFile(
    filePath,
    source,
    ts.ScriptTarget.Latest,
    true,
  )
  const calls: string[] = []

  function visit(node: ts.Node) {
    if (ts.isCallExpression(node)) {
      if (ts.isIdentifier(node.expression) && node.expression.text === 'fetch') {
        calls.push(
          `fetch at line ${syntaxTree.getLineAndCharacterOfPosition(node.getStart()).line + 1}`,
        )
      }

      if (
        ts.isPropertyAccessExpression(node.expression) &&
        ts.isIdentifier(node.expression.expression) &&
        httpClientNames.has(node.expression.expression.text) &&
        httpMethods.has(node.expression.name.text)
      ) {
        calls.push(
          `${node.expression.expression.text}.${node.expression.name.text} at line ${syntaxTree.getLineAndCharacterOfPosition(node.getStart()).line + 1}`,
        )
      }
    }

    ts.forEachChild(node, visit)
  }

  visit(syntaxTree)
  return calls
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

function getHttpClientImports(filePath: string): string[] {
  const source = readFileSync(filePath, 'utf8')
  const syntaxTree = ts.createSourceFile(
    filePath,
    source,
    ts.ScriptTarget.Latest,
    true,
  )
  const imports: string[] = []

  function visit(node: ts.Node) {
    if (
      ts.isImportDeclaration(node) &&
      ts.isStringLiteral(node.moduleSpecifier) &&
      node.importClause
    ) {
      const moduleName = node.moduleSpecifier.text
      const importsHttpClient =
        moduleName === 'axios' ||
        (moduleName.endsWith('/lib/api') &&
          node.importClause.namedBindings &&
          ts.isNamedImports(node.importClause.namedBindings) &&
          node.importClause.namedBindings.elements.some((element) =>
            ['api', 'publicApi', 'studentApi'].includes(
              (element.propertyName ?? element.name).text,
            ),
          ))

      if (importsHttpClient) imports.push(moduleName)
    }

    ts.forEachChild(node, visit)
  }

  visit(syntaxTree)
  return imports
}

function isTransportBoundary(filePath: string): boolean {
  const pathFromSource = relative(sourceRoot, filePath).replaceAll('\\', '/')
  return (
    pathFromSource.includes('/api/') ||
    pathFromSource === 'features/auth/auth.service.ts'
  )
}

function isHttpClientImportBoundary(filePath: string): boolean {
  const pathFromSource = relative(sourceRoot, filePath).replaceAll('\\', '/')
  return (
    pathFromSource.includes('/api/') ||
    pathFromSource === 'features/auth/auth.service.ts' ||
    pathFromSource === 'lib/api.ts'
  )
}

function findHttpCallsOutsideBoundaries(): string[] {
  return getProductionFiles(sourceRoot).flatMap((filePath) => {
    if (isTransportBoundary(filePath)) return []

    return getDirectHttpCalls(filePath).map(
      (call) => `${relative(sourceRoot, filePath)}: ${call}`,
    )
  })
}

function findRawFetchCalls(): string[] {
  return getProductionFiles(sourceRoot).flatMap((filePath) =>
    getDirectHttpCalls(filePath)
      .filter((call) => call.startsWith('fetch at line'))
      .map((call) => `${relative(sourceRoot, filePath)}: ${call}`),
  )
}

function findHttpClientImportsOutsideBoundaries(): string[] {
  return getProductionFiles(sourceRoot).flatMap((filePath) => {
    if (isHttpClientImportBoundary(filePath)) return []

    return getHttpClientImports(filePath).map(
      (specifier) => `${relative(sourceRoot, filePath)} -> ${specifier}`,
    )
  })
}

function resolveTypeScriptModule(sourcePath: string, specifier: string): string | null {
  if (!specifier.startsWith('.')) return null

  const basePath = resolve(dirname(sourcePath), specifier)
  const candidates = [
    basePath,
    `${basePath}.ts`,
    `${basePath}.tsx`,
    resolve(basePath, 'index.ts'),
    resolve(basePath, 'index.tsx'),
  ]

  return candidates.find((candidate) => {
    try {
      return readFileSync(candidate, 'utf8') !== undefined
    } catch {
      return false
    }
  }) ?? null
}

function getFeatureOwner(filePath: string): string | null {
  const featuresDirectory = resolve(sourceRoot, 'features')
  const pathFromFeatures = relative(featuresDirectory, filePath)
  if (pathFromFeatures.startsWith('..') || pathFromFeatures.startsWith('/')) {
    return null
  }

  return pathFromFeatures.split(/[\\/]/)[0] ?? null
}

function isEntryPoint(filePath: string): boolean {
  const featuresDirectory = resolve(sourceRoot, 'features')
  const pathFromFeatures = relative(featuresDirectory, filePath).replaceAll('\\', '/')
  return /^[^/]+\/index\.tsx?$/.test(pathFromFeatures)
}

function findCrossFeatureDeepImports(): string[] {
  const routeCompositionRoot = resolve(sourceRoot, 'routes/AppRoutes.tsx')

  return getProductionFiles(sourceRoot).flatMap((sourcePath) => {
    if (sourcePath === routeCompositionRoot) return []

    const sourceOwner = getFeatureOwner(sourcePath)
    return getModuleSpecifiers(sourcePath).flatMap((specifier) => {
      const targetPath = resolveTypeScriptModule(sourcePath, specifier)
      if (!targetPath) return []

      const targetOwner = getFeatureOwner(targetPath)
      if (!targetOwner || targetOwner === sourceOwner || isEntryPoint(targetPath)) {
        return []
      }

      return [`${relative(sourceRoot, sourcePath)} -> ${relative(sourceRoot, targetPath)}`]
    })
  })
}

function findUpwardLayerInversions(): string[] {
  return getProductionFiles(sourceRoot).flatMap((sourcePath) => {
    const sourceRel = relative(sourceRoot, sourcePath).replaceAll('\\', '/')
    const sourceLayer = sourceRel.split('/')[0]

    return getModuleSpecifiers(sourcePath).flatMap((specifier) => {
      const targetPath = resolveTypeScriptModule(sourcePath, specifier)
      if (!targetPath) return []

      const targetRel = relative(sourceRoot, targetPath).replaceAll('\\', '/')
      const targetLayer = targetRel.split('/')[0]

      const isForbidden =
        (sourceLayer === 'components' && targetLayer === 'features') ||
        (sourceLayer === 'features' && targetLayer === 'routes') ||
        (sourceLayer === 'layout' && targetLayer === 'routes')

      return isForbidden ? [`${sourceRel} -> ${targetRel}`] : []
    })
  })
}

describe('frontend dependency direction', () => {
  it('keeps direct HTTP requests inside feature API adapters and the auth service', () => {
    expect(findHttpCallsOutsideBoundaries()).toEqual([])
  }, 15_000)

  it('forbids raw fetch() calls in production code so CSRF headers are always attached', () => {
    expect(findRawFetchCalls()).toEqual([])
  }, 15_000)

  it('removes the unused legacy features/domain folder completely', () => {
    expect(existsSync(resolve(sourceRoot, 'features/domain'))).toBe(false)
  })

  it('keeps HTTP client imports inside API boundaries', () => {
    expect(findHttpClientImportsOutsideBoundaries()).toEqual([])
  })

  it('routes cross-feature imports through feature entry points', () => {
    expect(findCrossFeatureDeepImports()).toEqual([])
  }, 15_000)

  it('prevents upward layer inversions across components, features, layout, and routes', () => {
    expect(findUpwardLayerInversions()).toEqual([])
  }, 15_000)
})
