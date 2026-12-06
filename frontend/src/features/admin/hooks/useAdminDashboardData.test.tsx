import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import * as adminApi from '../api'
import { useAdminDashboardData } from './useAdminDashboardData'

function createQueryClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } })
}

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
}

describe('useAdminDashboardData', () => {
  it('loads dashboard resources with their existing cache keys and university-wide scope', async () => {
    const summary = vi.spyOn(adminApi, 'fetchAdminDashboardSummary').mockResolvedValue({} as never)
    const departments = vi.spyOn(adminApi, 'fetchReportDepartments').mockResolvedValue([])
    const history = vi.spyOn(adminApi, 'fetchHistoricalTerms').mockResolvedValue([])
    const queryClient = createQueryClient()

    const { result } = renderHook(() => useAdminDashboardData(''), {
      wrapper: createWrapper(queryClient),
    })

    await waitFor(() => expect(result.current.summary.data).toEqual({}))
    expect(summary).toHaveBeenCalledWith(undefined)
    expect(departments).toHaveBeenCalledOnce()
    expect(history).toHaveBeenCalledOnce()
    expect(queryClient.getQueryCache().getAll().map((query) => query.queryKey)).toEqual(
      expect.arrayContaining([
        ['admin', 'departments'],
        ['admin', 'dashboard', 'summary', { departmentId: undefined }],
        ['admin', 'historical-terms'],
      ]),
    )
  })

  it('includes the selected department in the summary key and request', async () => {
    const summary = vi.spyOn(adminApi, 'fetchAdminDashboardSummary').mockResolvedValue({} as never)
    vi.spyOn(adminApi, 'fetchReportDepartments').mockResolvedValue([])
    vi.spyOn(adminApi, 'fetchHistoricalTerms').mockResolvedValue([])
    const queryClient = createQueryClient()

    renderHook(() => useAdminDashboardData('department-1'), {
      wrapper: createWrapper(queryClient),
    })

    await waitFor(() => expect(summary).toHaveBeenCalledWith('department-1'))
    expect(queryClient.getQueryCache().getAll().map((query) => query.queryKey)).toContainEqual([
      'admin',
      'dashboard',
      'summary',
      { departmentId: 'department-1' },
    ])
  })
})
