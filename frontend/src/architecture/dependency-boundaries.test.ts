/// <reference types="node" />

import { readdirSync, readFileSync } from 'node:fs'
import { relative, resolve } from 'node:path'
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

function isTransportBoundary(filePath: string): boolean {
  const pathFromSource = relative(sourceRoot, filePath).replaceAll('\\', '/')
  return (
    pathFromSource.includes('/api/') ||
    pathFromSource === 'features/auth/auth.service.ts'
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

describe('frontend dependency direction', () => {
  it('keeps direct HTTP requests inside feature API adapters and the auth service', () => {
    expect(findHttpCallsOutsideBoundaries()).toEqual([])
  })
})
