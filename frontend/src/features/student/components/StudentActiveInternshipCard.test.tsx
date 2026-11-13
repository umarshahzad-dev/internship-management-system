import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { StudentActiveInternshipCard } from './StudentActiveInternshipCard'

const internship = {
  id: 'internship-1',
  status: 'ONGOING',
  startDate: '2026-07-01',
  endDate: '2026-08-31',
  totalWorkingDays: 42,
  companyName: 'Teknoloji A.Ş.',
  companyIsVerified: true,
  nextAction: 'START_LOGGING' as const,
  revisionNote: null,
  employerEvaluationStatus: 'PENDING' as const,
  employerTokenExpiresAt: null,
}

describe('StudentActiveInternshipCard', () => {
  it('renders the existing internship summary and forwards detail navigation', () => {
    const onOpen = vi.fn()

    render(<StudentActiveInternshipCard internship={internship} onOpen={onOpen} />)

    expect(screen.getByText('Aktif Staj Kaydı')).toBeInTheDocument()
    expect(screen.getByText('Teknoloji A.Ş.')).toBeInTheDocument()
    expect(screen.getByText('Doğrulanmış Firma')).toBeInTheDocument()
    expect(screen.getByText('42 Gün')).toBeInTheDocument()
    expect(screen.getByText('Bekliyor')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Staj Detayı ve Günlükler/i }))

    expect(onOpen).toHaveBeenCalledWith('internship-1')
  })

  it('keeps the verification badge hidden for an unverified company', () => {
    render(
      <StudentActiveInternshipCard
        internship={{ ...internship, companyIsVerified: false }}
        onOpen={vi.fn()}
      />,
    )

    expect(screen.queryByText('Doğrulanmış Firma')).not.toBeInTheDocument()
  })
})
