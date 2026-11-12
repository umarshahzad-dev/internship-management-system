import { describe, expect, it } from 'vitest'
import type { CompanyListItem } from '../api/internships'
import type { InternshipListItem } from '../internship.types'
import { buildInternshipListView } from './internship-list-view'

function internship(overrides: Partial<InternshipListItem>): InternshipListItem {
  return {
    id: 'internship-1',
    status: 'ONGOING',
    startDate: '2026-07-01',
    endDate: '2026-07-31',
    ...overrides,
  }
}

describe('buildInternshipListView', () => {
  it('fills a missing company name, searches case-insensitively, and paginates after sorting', () => {
    const internships = [
      internship({ id: 'later', companyId: 'company-1', startDate: '2026-07-01' }),
      internship({ id: 'earlier', companyId: 'company-1', startDate: '2026-06-01' }),
      internship({ id: 'unmatched', companyName: 'Other Company' }),
    ]
    const companies: CompanyListItem[] = [{ id: 'company-1', name: 'Alpha Works' }]

    const result = buildInternshipListView({
      internships,
      companies,
      search: 'ALPHA',
      sort: 'date',
      page: 2,
      pageSize: 1,
    })

    expect(result.rows.map((row) => row.id)).toEqual(['earlier', 'later'])
    expect(result.rows[0].companyName).toBe('Alpha Works')
    expect(result.pageRows.map((row) => row.id)).toEqual(['later'])
    expect(result.totalPages).toBe(2)
  })

  it('sorts by status and retains a minimum of one page for an empty result', () => {
    const result = buildInternshipListView({
      internships: [
        internship({ id: 'ongoing', status: 'ONGOING' }),
        internship({ id: 'draft', status: 'DRAFT' }),
      ],
      companies: [],
      search: 'not present',
      sort: 'status',
      page: 1,
      pageSize: 20,
    })

    expect(result.rows).toEqual([])
    expect(result.pageRows).toEqual([])
    expect(result.totalPages).toBe(1)
  })
})
