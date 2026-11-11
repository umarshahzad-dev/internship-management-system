import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  AcademicEmployerEvaluationSummary,
  EmployerEvaluationStatusBadge,
} from './AcademicEmployerEvaluationSummary'

describe('AcademicEmployerEvaluationSummary', () => {
  it('shows the current pending state and calls resend and manual-entry actions', () => {
    const onResend = vi.fn()
    const onManualUpload = vi.fn()

    render(
      <AcademicEmployerEvaluationSummary
        evaluation={null}
        isResending={false}
        onResend={onResend}
        onManualUpload={onManualUpload}
      />,
    )

    expect(screen.getByText('Bekleniyor')).toBeVisible()
    expect(screen.getByText(/İşveren henüz dijital değerlendirme bağlantısını onaylamadı/)).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: 'Değerlendirme Linkini Yeniden Gönder' }))
    fireEvent.click(screen.getByRole('button', { name: 'Elden Sicil Fişi Yükle' }))

    expect(onResend).toHaveBeenCalledTimes(1)
    expect(onManualUpload).toHaveBeenCalledTimes(1)
  })

  it('shows employer details and the existing method-based status badge for a saved evaluation', () => {
    render(
      <AcademicEmployerEvaluationSummary
        evaluation={{
          method: 'DIGITAL',
          employerName: 'Ada Yılmaz',
          submittedAt: '2026-10-14T12:00:00.000Z',
          grades: { attendance: { letter: 'A', score: 5 } },
        }}
        isResending={false}
        onResend={vi.fn()}
        onManualUpload={vi.fn()}
      />,
    )

    expect(screen.getByText('Ada Yılmaz')).toBeVisible()
    expect(screen.getByText('Dijital Onay')).toBeVisible()
    expect(screen.getByText('İşveren Bekleniyor')).toBeVisible()
    expect(screen.getByText('A (5 Puan)')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Değerlendirme Linkini Yeniden Gönder' })).not.toBeInTheDocument()
  })

  it('retains the manual and submitted badge labels used by the evaluation list', () => {
    const { rerender } = render(<EmployerEvaluationStatusBadge status="MANUAL" />)
    expect(screen.getByText('Elden Teslim Edildi')).toBeVisible()

    rerender(<EmployerEvaluationStatusBadge status="SUBMITTED" />)
    expect(screen.getByText('İşveren Puanladı')).toBeVisible()
  })
})
