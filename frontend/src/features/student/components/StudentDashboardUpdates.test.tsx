import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { StudentDashboardUpdates } from './StudentDashboardUpdates'

describe('StudentDashboardUpdates', () => {
  it('renders dashboard updates and forwards calendar and internship navigation', () => {
    const onViewCalendar = vi.fn()
    const onViewInternship = vi.fn()

    render(
      <StudentDashboardUpdates
        announcements={[
          {
            id: 'announcement-1',
            title: 'Başvuru dönemi',
            content: 'Staj başvuruları açıldı.',
            createdAt: '2026-04-01',
            departmentId: null,
          },
        ]}
        upcomingCalendar={{
          terms: [],
          holidays: [{ id: 'holiday-1', name: 'Resmî Tatil', date: '2026-07-15' }],
          activeWindow: {
            termName: 'Yaz Dönemi',
            applicationStart: '2026-04-01',
            applicationEnd: '2026-05-15',
          },
        }}
        history={[
          {
            id: 'internship-1',
            companyName: 'Önceki Kurum',
            startDate: '2025-06-01',
            endDate: '2025-06-30',
            status: 'COMPLETED',
            outcome: 'PASS',
          },
        ]}
        onViewCalendar={onViewCalendar}
        onViewInternship={onViewInternship}
      />,
    )

    expect(screen.getByText('Başvuru dönemi')).toBeInTheDocument()
    expect(screen.getByText('Yaz Dönemi — Başvuru Açık')).toBeInTheDocument()
    expect(screen.getByText('Resmî Tatil')).toBeInTheDocument()
    expect(screen.getByText('Önceki Kurum')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Tümünü Gör' }))
    fireEvent.click(screen.getByRole('button', { name: 'Görüntüle' }))

    expect(onViewCalendar).toHaveBeenCalledOnce()
    expect(onViewInternship).toHaveBeenCalledWith('internship-1')
  })
})
