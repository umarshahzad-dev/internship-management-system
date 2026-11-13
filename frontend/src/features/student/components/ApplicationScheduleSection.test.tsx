import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ApplicationScheduleSection } from './ApplicationScheduleSection'

function renderSection(overrides: Partial<React.ComponentProps<typeof ApplicationScheduleSection>> = {}) {
  const props: React.ComponentProps<typeof ApplicationScheduleSection> = {
    startDate: '',
    onStartDateChange: vi.fn(),
    endDate: '',
    onEndDateChange: vi.fn(),
    isDateWithinTerm: true,
    calculatedWorkingDays: 20,
    isWorkingDaysValid: true,
    minInternshipDays: 20,
    maxInternshipDays: 60,
    scopes: ['SOFTWARE'],
    onScopesChange: vi.fn(),
    scopeOtherNote: '',
    onScopeOtherNoteChange: vi.fn(),
    isRemote: false,
    onRemoteChange: vi.fn(),
    isPaidInternship: true,
    onPaidInternshipChange: vi.fn(),
    ...overrides,
  }

  return { ...render(<ApplicationScheduleSection {...props} />), props }
}

describe('ApplicationScheduleSection', () => {
  it('emits date changes and preserves the existing scope choices', () => {
    const onStartDateChange = vi.fn()
    const onScopesChange = vi.fn()
    const onScopeOtherNoteChange = vi.fn()
    renderSection({ onStartDateChange, onScopesChange, onScopeOtherNoteChange })

    const dateInputs = screen.getAllByDisplayValue('')
    fireEvent.change(dateInputs[0], { target: { value: '2026-06-01' } })
    expect(onStartDateChange).toHaveBeenCalledWith('2026-06-01')

    expect(screen.getByText('Yazılım Geliştirme')).toBeInTheDocument()
    expect(screen.getByText('Diğer')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Diğer'))
    expect(onScopesChange).toHaveBeenCalledWith(['SOFTWARE', 'OTHER'])
  })

  it('emits changes for the selected other-scope detail', () => {
    const onScopeOtherNoteChange = vi.fn()
    renderSection({ scopes: ['SOFTWARE', 'OTHER'], onScopeOtherNoteChange })

    const otherScopeInput = screen.getByPlaceholderText('Kapsamı belirtiniz...')
    fireEvent.change(otherScopeInput, { target: { value: 'Mobil uygulama geliştirme' } })
    expect(onScopeOtherNoteChange).toHaveBeenCalledWith('Mobil uygulama geliştirme')
  })

  it('shows the existing term and working-day feedback and exposes toggle values', () => {
    const onRemoteChange = vi.fn()
    const onPaidInternshipChange = vi.fn()
    renderSection({
      activeTerm: {
        termName: '2026 Yaz',
        applicationStart: '2026-04-01',
        applicationEnd: '2026-05-01',
        internshipStart: '2026-06-01',
        internshipEnd: '2026-09-01',
      },
      calculatedWorkingDays: 19,
      isWorkingDaysValid: false,
      onRemoteChange,
      onPaidInternshipChange,
    })

    expect(screen.getByText(/2026 Yaz Staj Dönemi Aralığı/)).toBeInTheDocument()
    expect(screen.getByText('Bölüm asgarisi 20 iş günüdür!')).toBeInTheDocument()

    const toggles = screen.getAllByRole('checkbox')
    fireEvent.click(toggles.at(-2)!)
    fireEvent.click(toggles.at(-1)!)
    expect(onRemoteChange).toHaveBeenCalledWith(true)
    expect(onPaidInternshipChange).toHaveBeenCalledWith(false)
  })

  it('shows the existing warnings for dates outside the term and days above the maximum', () => {
    renderSection({
      activeTerm: {
        termName: '2026 Yaz',
        applicationStart: '2026-04-01',
        applicationEnd: '2026-05-01',
        internshipStart: '2026-06-01',
        internshipEnd: '2026-09-01',
      },
      isDateWithinTerm: false,
      calculatedWorkingDays: 61,
    })

    expect(
      screen.getByText(/Seçilen staj tarihleri, aktif akademik dönemin staj tarih aralığı/),
    ).toBeInTheDocument()
    expect(screen.getByText('Bölüm azamisi 60 iş günüdür!')).toBeInTheDocument()
  })
})
