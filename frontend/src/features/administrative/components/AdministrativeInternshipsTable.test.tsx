import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { InternshipArchiveItem } from './AdministrativeInternshipsTable'
import { AdministrativeInternshipsTable } from './AdministrativeInternshipsTable'

const rows: InternshipArchiveItem[] = [
  {
    id: 'row-1', internshipId: 'internship-1', studentId: 'student-1',
    studentName: 'Ada Student', studentNumber: '2024001', companyName: 'Example Ltd',
    startDate: '2026-06-01', endDate: '2026-07-01', status: 'ACTIVE', internshipStatus: 'ONGOING',
  },
  {
    id: 'row-2', internshipId: 'internship-2', studentName: 'No Student Id',
    status: 'PENDING', internshipStatus: 'APPROVED_PENDING_SGK',
  },
]

describe('AdministrativeInternshipsTable', () => {
  it('preserves archive columns, student link, status presentation, and detail callback', () => {
    const onView = vi.fn()
    render(
      <MemoryRouter>
        <AdministrativeInternshipsTable rows={rows} onView={onView} />
      </MemoryRouter>,
    )

    const row = screen.getByRole('row', { name: /Ada Student/ })
    expect(within(row).getByText('2024001')).toBeVisible()
    expect(within(row).getByText('Example Ltd')).toBeVisible()
    expect(within(row).getByText('2026-06-01 — 2026-07-01')).toBeVisible()
    const ongoingBadge = within(row).getByText('Aktif Staj')
    expect(ongoingBadge).toBeVisible()
    expect(ongoingBadge.className).toContain('bg-blue-100')
    expect(within(row).getByRole('link', { name: 'Ada Student' })).toHaveAttribute(
      'href',
      '/admin-staff/students/student-1/file',
    )
    fireEvent.click(within(row).getByRole('button', { name: 'Detay' }))
    expect(onView).toHaveBeenCalledWith(rows[0])

    const secondRow = screen.getByRole('row', { name: /No Student Id/ })
    const pendingSgkBadge = within(secondRow).getByText('SGK Bekleyen')
    expect(pendingSgkBadge).toBeVisible()
    expect(pendingSgkBadge.className).toContain('bg-red/10')
    expect(within(secondRow).queryByRole('link')).not.toBeInTheDocument()
  })
})
