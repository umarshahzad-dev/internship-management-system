import type { CompanyListItem } from '../api/internships'
import type { InternshipListItem } from '../internship.types'

interface InternshipListViewInput {
  internships: InternshipListItem[]
  companies: CompanyListItem[]
  search: string
  sort: string
  page: number
  pageSize: number
}

interface InternshipListView {
  rows: InternshipListItem[]
  pageRows: InternshipListItem[]
  totalPages: number
}

export function buildInternshipListView({
  internships,
  companies,
  search,
  sort,
  page,
  pageSize,
}: InternshipListViewInput): InternshipListView {
  const rows = internships
    .map((row) => ({
      ...row,
      companyName:
        row.companyName ?? companies.find((company) => company.id === row.companyId)?.name,
    }))
    .filter((row) =>
      `${row.companyName ?? ''} ${row.studentName ?? ''} ${row.studentNumber ?? ''} ${row.status}`
        .toLowerCase()
        .includes(search.toLowerCase()),
    )
    .sort((a, b) =>
      sort === 'date'
        ? a.startDate.localeCompare(b.startDate)
        : sort === 'status'
          ? a.status.localeCompare(b.status)
          : 0,
    )

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize))
  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize)

  return { rows, pageRows, totalPages }
}
