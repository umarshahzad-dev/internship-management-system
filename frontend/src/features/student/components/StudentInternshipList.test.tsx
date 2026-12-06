import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { StudentInternshipList } from './StudentInternshipList'

describe('StudentInternshipList', () => {
  it('opens a row from the view button without also triggering the row click', () => {
    const onOpenInternship = vi.fn()
    render(
      <StudentInternshipList
        internships={[
          {
            id: 'internship-1',
            status: 'ONGOING',
            startDate: '2026-06-01',
            endDate: '2026-07-01',
            companyName: 'Example Company',
            createdAt: '2026-05-01',
          },
        ]}
        total={1}
        page={1}
        totalPages={1}
        limit={10}
        onPageChange={vi.fn()}
        onOpenInternship={onOpenInternship}
      />,
    )

    const row = screen.getByRole('row', { name: /Example Company/ })
    fireEvent.click(within(row).getByRole('button', { name: 'Görüntüle' }))

    expect(onOpenInternship).toHaveBeenCalledTimes(1)
    expect(onOpenInternship).toHaveBeenCalledWith('internship-1')
  })
})
