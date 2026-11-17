import { QueryClient } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'

import { invalidateDepartmentScopedQueries, isDepartmentScopedQueryKey } from './department-query-scope'

describe('department query scope', () => {
  it.each([
    'departments',
    'internships',
    'daily-logs',
    'application-documents',
    'companies',
    'users',
    'sgk',
  ])('recognizes %s query keys as department scoped', (domain) => {
    expect(isDepartmentScopedQueryKey([domain])).toBe(true)
  })

  it.each([
    { label: 'empty', queryKey: [] },
    { label: 'admin', queryKey: ['admin', 'dashboard'] },
    { label: 'auth', queryKey: ['auth', 'me'] },
    { label: 'non-string', queryKey: [42, 'internships'] },
  ])('does not scope unrelated query keys: $label', ({ queryKey }) => {
      expect(isDepartmentScopedQueryKey(queryKey)).toBe(false)
  })

  it('invalidates only department-scoped queries', async () => {
    const client = new QueryClient()
    client.setQueryData(['internships', 'department-a'], ['old'])
    client.setQueryData(['auth', 'me'], { id: 'user-1' })

    await invalidateDepartmentScopedQueries(client)

    expect(client.getQueryState(['internships', 'department-a'])?.isInvalidated).toBe(true)
    expect(client.getQueryState(['auth', 'me'])?.isInvalidated).toBe(false)
  })
})
