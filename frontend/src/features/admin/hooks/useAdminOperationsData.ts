import { useQuery } from '@tanstack/react-query'
import {
  fetchAdminOperationDepartments,
  fetchAdminOperations,
} from '../api/operations'
import type { AdminOperationsMode } from '../api/operations'

type AdminOperationsFilters = Record<string, string>

type AdminOperationsTableState = {
  search: string
  filters: AdminOperationsFilters
  page: number
  pageSize: number
  sort: string
  sortDir: string
}

export function useAdminOperationsData(
  mode: AdminOperationsMode,
  table: AdminOperationsTableState,
) {
  const list = useQuery({
    queryKey: [
      mode,
      table.search,
      table.filters,
      table.page,
      table.pageSize,
      table.sort,
      table.sortDir,
    ],
    queryFn: () => fetchAdminOperations(mode, {
      search: table.search,
      role: table.filters.role,
      departmentId: table.filters.departmentId,
      page: table.page,
      pageSize: table.pageSize,
      sortBy: table.sort,
      sortDir: table.sortDir,
    }),
  })

  const departments = useQuery({
    queryKey: ['departments', 'options'],
    queryFn: fetchAdminOperationDepartments,
    enabled: mode === 'users',
  })

  return { list, departments }
}
