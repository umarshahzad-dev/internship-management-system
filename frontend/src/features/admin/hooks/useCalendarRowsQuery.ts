import { useQuery } from '@tanstack/react-query'
import { fetchCalendarRows } from '../api/calendar'
import type { FetchCalendarRowsInput } from '../api/calendar'

export function useCalendarRowsQuery(input: FetchCalendarRowsInput) {
  return useQuery({
    queryKey: [
      'calendar',
      input.tab,
      input.search,
      input.page,
      input.pageSize,
      input.sortDir,
      input.year,
    ],
    queryFn: () => fetchCalendarRows(input),
  })
}
