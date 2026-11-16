import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { UserRole } from '../../auth'
import { fetchDashboardOperations } from '../api/dashboard'
import { useDashboardOperations } from './useDashboardOperations'

vi.mock('../api/dashboard', () => ({
  fetchDashboardOperations: vi.fn(),
}))

describe('useDashboardOperations', () => {
  afterEach(() => vi.clearAllMocks())

  it.each(['STUDENT', 'ACADEMIC', 'ADMINISTRATIVE', 'ADMIN'] as UserRole[])(
    'preserves the operations query key and role for %s',
    async (role) => {
      vi.mocked(fetchDashboardOperations).mockResolvedValue([])
      const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
      })
      const wrapper = ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      )

      renderHook(() => useDashboardOperations(role), { wrapper })

      await waitFor(() => expect(fetchDashboardOperations).toHaveBeenCalledWith(role))
      expect(queryClient.getQueryCache().find({
        queryKey: ['dashboard', 'operations', role],
      })).toBeDefined()
    },
  )
})
