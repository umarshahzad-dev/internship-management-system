import { describe, expect, it } from 'vitest'
import type { CompanyListItem } from '../api/internships'
import type { InternshipListItem } from '../internship.types'
import { enrichInternshipCompanyNames } from './enrich-company-names'

function internship(overrides: Partial<InternshipListItem>): InternshipListItem {
  return {
    id: 'internship-1',
    status: 'ONGOING',
    startDate: '2026-06-01',
    endDate: '2026-07-01',
    ...overrides,
  }
}

describe('enrichInternshipCompanyNames', () => {
  it('keeps an existing company name before consulting the company list', () => {
    const rows = enrichInternshipCompanyNames(
      [internship({ companyId: 'company-1', companyName: 'Saved company name' })],
      [{ id: 'company-1', name: 'Current company name' }],
    )

    expect(rows[0].companyName).toBe('Saved company name')
  })

  it('uses the matching company name and leaves unmatched names absent', () => {
    const companies: CompanyListItem[] = [{ id: 'company-1', name: 'Resolved company' }]
    const rows = enrichInternshipCompanyNames(
      [internship({ id: 'matched', companyId: 'company-1' }), internship({ id: 'missing' })],
      companies,
    )

    expect(rows.map((row) => row.companyName)).toEqual(['Resolved company', undefined])
  })
})
