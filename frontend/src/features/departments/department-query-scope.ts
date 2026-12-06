import type { QueryClient } from '@tanstack/react-query'
import { queryClient as defaultQueryClient } from '../../lib/query-client'

const departmentScopedDomains = new Set([
  'announcements',
  'calendar',
  'departments',
  'internships',
  'daily-logs',
  'application-documents',
  'companies',
  'users',
  'sgk',
  'system-configs',
  'student-file',
])

export function isDepartmentScopedQueryKey(queryKey: readonly unknown[]) {
  if (typeof queryKey[0] !== 'string') return false
  if (queryKey[0] === 'admin') return queryKey[1] !== 'dashboard'
  return departmentScopedDomains.has(queryKey[0])
}

export function invalidateDepartmentScopedQueries(client: QueryClient = defaultQueryClient) {
  return client.invalidateQueries({ predicate: (query) => isDepartmentScopedQueryKey(query.queryKey) })
}
