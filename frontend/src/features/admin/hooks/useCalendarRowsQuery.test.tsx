import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchCalendarRows } from '../api/calendar'
import type { FetchCalendarRowsInput } from '../api/calendar'
import { useCalendarRowsQuery } from './useCalendarRowsQuery'

vi.mock('../api/calendar', () => ({ fetchCalendarRows: vi.fn() }))

const input: FetchCalendarRowsInput = {
  tab: 'holidays',
  search: 'Bayram',
  year: '2032',
  page: 2,
  pageSize: 25,
  sortDir: 'desc',
}

describe('useCalendarRowsQuery', () => {
  afterEach(() => vi.clearAllMocks())

  it('preserves the calendar query key and fetch arguments', async () => {
    vi.mocked(fetchCalendarRows).mockResolvedValue({ items: [], total: 0, page: 2, pageSize: 25 })
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    renderHook(() => useCalendarRowsQuery(input), {
      wrapper: ({ children }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>,
    })

    await waitFor(() => expect(fetchCalendarRows).toHaveBeenCalledWith(input))
    expect(queryClient.getQueryCache().find({
      queryKey: ['calendar', 'holidays', 'Bayram', 2, 25, 'desc', '2032'],
    })).toBeDefined()
  })
})
