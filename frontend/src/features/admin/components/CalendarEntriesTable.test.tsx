import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CalendarEntriesTable } from './CalendarEntriesTable'

describe('CalendarEntriesTable', () => {
  afterEach(() => vi.useRealTimers())

  it('preserves internship term status labels based on the current UTC date', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2032-07-15T12:00:00.000Z'))

    render(
      <CalendarEntriesTable
        tab="terms"
        rows={[
          { id: 'future', internshipStart: '2032-07-16', internshipEnd: '2032-07-31' },
          { id: 'past', internshipStart: '2032-06-01', internshipEnd: '2032-07-14' },
          { id: 'active', internshipStart: '2032-07-01', internshipEnd: '2032-07-31' },
        ]}
        departments={[]}
        onEditTerm={() => undefined}
        onDeleteTerm={() => undefined}
        onEditHoliday={() => undefined}
        onDeleteHoliday={() => undefined}
      />,
    )

    expect(screen.getByText('Gelecek')).toBeInTheDocument()
    expect(screen.getByText('Geçmiş')).toBeInTheDocument()
    expect(screen.getByText('Aktif')).toBeInTheDocument()
  })

  it('shows the matching department name for a department holiday', async () => {
    const user = userEvent.setup()
    const row = { id: 'holiday-1', holidayDate: '2032-08-30', name: 'Zafer Bayramı', departmentId: 'department-1' }
    const onEditHoliday = vi.fn()
    const onDeleteHoliday = vi.fn()

    render(
      <CalendarEntriesTable
        tab="holidays"
        rows={[row]}
        departments={[{ id: 'department-1', name: 'Bilgisayar Mühendisliği' }]}
        onEditTerm={() => undefined}
        onDeleteTerm={() => undefined}
        onEditHoliday={onEditHoliday}
        onDeleteHoliday={onDeleteHoliday}
      />,
    )

    expect(screen.getByText('Bilgisayar Mühendisliği')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Düzenle' }))
    expect(onEditHoliday).toHaveBeenCalledWith(row)
    await user.click(screen.getByRole('button', { name: 'Sil' }))
    expect(onDeleteHoliday).toHaveBeenCalledWith('holiday-1')
  })
})
