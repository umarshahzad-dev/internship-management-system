import { describe, expect, it } from 'vitest'
import { filterAdministrativeInternshipArchive } from './internship-archive-filter'

const rows = [
  {
    id: 'ongoing-2026',
    studentName: 'Ada Student',
    studentNumber: '2026001',
    companyName: 'Example Ltd',
    status: 'ACTIVE',
    internshipStatus: 'ONGOING',
    startDate: '2026-06-01',
    endDate: '2026-07-01',
  },
  {
    id: 'completed-2026',
    studentName: 'Bora Student',
    studentNumber: '2026002',
    companyName: 'Example Ltd',
    status: 'ACTIVE',
    internshipStatus: 'COMPLETED',
    startDate: '2026-04-01',
    endDate: '2026-05-01',
  },
  {
    id: 'fallback-2025',
    studentName: 'Cem Student',
    studentNumber: '2025003',
    companyName: 'Other Ltd',
    status: 'ONGOING',
    startDate: '2025-06-01',
    endDate: '2025-07-01',
  },
]

describe('filterAdministrativeInternshipArchive', () => {
  it('combines the existing search, status, and start-year filters', () => {
    const filtered = filterAdministrativeInternshipArchive(rows, {
      search: '  EXAMPLE LTD  ',
      status: 'ONGOING',
      term: '2026',
      endingWithin: 0,
    })

    expect(filtered.map(({ id }) => id)).toEqual(['ongoing-2026'])
  })

  it('uses the display status when internshipStatus is absent and preserves row order', () => {
    const filtered = filterAdministrativeInternshipArchive(rows, {
      search: '',
      status: 'ONGOING',
      term: '',
      endingWithin: 0,
    })

    expect(filtered.map(({ id }) => id)).toEqual(['ongoing-2026', 'fallback-2025'])
  })
})
