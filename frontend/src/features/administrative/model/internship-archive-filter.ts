import { matchesAdministrativeSgkSearch } from './administrative-sgk-search'
import { matchesInternshipEndingWindow } from './internship-ending-window'

interface InternshipArchiveFilterRow {
  studentName?: string | null
  studentNumber?: string | null
  companyName?: string | null
  internshipStatus?: string
  status?: string
  startDate?: string
  endDate?: string
}

interface InternshipArchiveFilters {
  search: string
  status: string
  term: string
  endingWithin: number
}

export function filterAdministrativeInternshipArchive<Row extends InternshipArchiveFilterRow>(
  rows: Row[],
  filters: InternshipArchiveFilters,
): Row[] {
  return rows.filter((row) => {
    const matchesSearch = matchesAdministrativeSgkSearch(row, filters.search)
    const rowStatus = row.internshipStatus || row.status || ''
    const matchesStatus = !filters.status || rowStatus === filters.status
    const matchesTerm = !filters.term || (row.startDate?.startsWith(filters.term) ?? false)
    const matchesEndingWindow = matchesInternshipEndingWindow(
      rowStatus,
      row.endDate,
      filters.endingWithin,
    )

    return matchesSearch && matchesStatus && matchesTerm && matchesEndingWindow
  })
}
