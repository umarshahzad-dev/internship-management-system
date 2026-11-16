import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  fetchAdminOperationDepartments,
  fetchAdminOperations,
} from '../api/operations'
import { useAdminOperationsData } from './useAdminOperationsData'

vi.mock('../api/operations', () => ({
  fetchAdminOperationDepartments: vi.fn(),
  fetchAdminOperations: vi.fn(),
}))

function renderOperationsData(mode: 'users' | 'departments') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const table = {
    search: 'Ada',
    filters: { role: 'ACADEMIC', departmentId: 'department-1' },
    page: 2,
    pageSize: 25,
    sort: 'lastName',
    sortDir: 'asc',
  }

  const rendered = renderHook(
    () => useAdminOperationsData(mode, table),
    { wrapper: ({ children }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider> },
  )

  return { ...rendered, queryClient, table }
}

describe('useAdminOperationsData', () => {
  afterEach(() => vi.clearAllMocks())

  it('preserves the operations query key and all current list arguments', async () => {
    vi.mocked(fetchAdminOperations).mockResolvedValue({ items: [], total: 0, page: 2, pageSize: 25 })
    vi.mocked(fetchAdminOperationDepartments).mockResolvedValue([])
    const { queryClient, table } = renderOperationsData('users')

    await waitFor(() => {
      expect(fetchAdminOperations).toHaveBeenCalledWith('users', {
        search: 'Ada',
        role: 'ACADEMIC',
        departmentId: 'department-1',
        page: 2,
        pageSize: 25,
        sortBy: 'lastName',
        sortDir: 'asc',
      })
      expect(fetchAdminOperationDepartments).toHaveBeenCalledOnce()
    })
    expect(queryClient.getQueryCache().find({
      queryKey: ['users', table.search, table.filters, table.page, table.pageSize, table.sort, table.sortDir],
    })).toBeDefined()
    expect(queryClient.getQueryCache().find({ queryKey: ['departments', 'options'] })).toBeDefined()
  })

  it('does not fetch department options in department mode', async () => {
    vi.mocked(fetchAdminOperations).mockResolvedValue({ items: [], total: 0, page: 2, pageSize: 25 })
    const { queryClient } = renderOperationsData('departments')

    await waitFor(() => expect(fetchAdminOperations).toHaveBeenCalledOnce())
    expect(fetchAdminOperations).toHaveBeenCalledWith('departments', expect.objectContaining({
      search: 'Ada',
      role: 'ACADEMIC',
      departmentId: 'department-1',
    }))
    expect(fetchAdminOperationDepartments).not.toHaveBeenCalled()
    expect(queryClient.getQueryCache().find({ queryKey: ['departments', 'options'] })).toBeDefined()
  })
})
