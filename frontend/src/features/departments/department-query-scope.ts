import type { QueryClient } from '@tanstack/react-query'
import { queryClient as defaultQueryClient } from '../../lib/query-client'

const departmentScopedDomains = new Set([
  'departments',
  'internships',
  'daily-logs',
  'application-documents',
  'companies',
  'users',
  'sgk',
])

export function isDepartmentScopedQueryKey(queryKey: readonly unknown[]) {
  return typeof queryKey[0] === 'string' && departmentScopedDomains.has(queryKey[0])
}

export function invalidateDepartmentScopedQueries(client: QueryClient = defaultQueryClient) {
  return client.invalidateQueries({ predicate: (query) => isDepartmentScopedQueryKey(query.queryKey) })
}
