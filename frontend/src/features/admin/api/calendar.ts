import { api, unwrapPaginatedResult } from '../../../lib/api'

export type CalendarRow = Record<string, unknown> & { id?: string }

export interface FetchCalendarRowsInput {
  tab: 'terms' | 'holidays'
  search: string
  year: string
  page: number
  pageSize: number
  sortDir: string
}

export async function fetchCalendarRows(input: FetchCalendarRowsInput) {
  const endpoint = input.tab === 'terms' ? '/calendars' : '/holidays'
  const { data } = await api.get<
    CalendarRow[] | { items: CalendarRow[]; total: number; page: number; pageSize: number }
  >(endpoint, {
    params: {
      search: input.search || undefined,
      year: input.year || undefined,
      page: input.page,
      pageSize: input.pageSize,
      sortDir: input.sortDir,
    },
  })
  return unwrapPaginatedResult(data)
}

export function saveCalendarEntry(
  payload: CalendarRow,
  holidayEditing: CalendarRow | null,
  termEditing: CalendarRow | null,
) {
  if (payload.holidayDate) {
    return holidayEditing
      ? api.patch(`/holidays/${String(holidayEditing.id)}`, payload)
      : api.post('/holidays', payload)
  }

  return termEditing
    ? api.patch(`/calendars/${String(termEditing.id)}`, payload)
    : api.post('/calendars', payload)
}

export function deleteCalendarEntry(id: string, type: 'term' | 'holiday') {
  return type === 'term'
    ? api.delete(`/calendars/${id}`)
    : api.delete(`/holidays/${id}`)
}
