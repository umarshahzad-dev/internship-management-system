import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StudentInternshipCompletedReport } from './StudentInternshipCompletedReport'

describe('StudentInternshipCompletedReport', () => {
  it('shows the current result, finalization date, employer grades, and comments', () => {
    render(
      <StudentInternshipCompletedReport
        internship={{
          academicNote: 'Komisyon notu',
          academicFinalizedAt: '2026-07-02T12:00:00.000Z',
          employerEvaluation: {
            id: 'evaluation-1',
            employerName: 'Supervisor',
            submittedAt: '2026-07-01',
            grades: { PROFESSIONALISM: 85, TEAM_WORK: 90 },
            comments: 'Olumlu değerlendirme',
          },
        }}
      />,
    )

    expect(screen.getByRole('heading', { name: 'Staj Sonuç Raporu' })).toBeInTheDocument()
    expect(screen.getByText('Komisyon Kararı: BAŞARILI (PASS)')).toBeInTheDocument()
    expect(screen.getByText(/Komisyon notu/)).toBeInTheDocument()
    expect(screen.getByText(/Onay Tarihi:/)).toBeInTheDocument()
    expect(screen.getByText('PROFESSIONALISM')).toBeInTheDocument()
    expect(screen.getByText('TEAM WORK')).toBeInTheDocument()
    expect(screen.getByText('85 / 100')).toBeInTheDocument()
    expect(screen.getByText('90 / 100')).toBeInTheDocument()
    expect(screen.getByText('Olumlu değerlendirme')).toBeInTheDocument()
  })

  it('keeps the result visible when employer evaluation data is missing', () => {
    render(
      <StudentInternshipCompletedReport
        internship={{ academicNote: null, academicFinalizedAt: null, employerEvaluation: null }}
      />,
    )

    expect(screen.getByText('Komisyon Kararı: BAŞARILI (PASS)')).toBeInTheDocument()
    expect(screen.queryByText('İşveren Değerlendirme Notları')).not.toBeInTheDocument()
  })
})
