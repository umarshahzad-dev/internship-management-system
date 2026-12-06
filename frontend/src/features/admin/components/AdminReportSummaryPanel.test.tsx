import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AdminReportSummaryPanel } from './AdminReportSummaryPanel'

describe('AdminReportSummaryPanel', () => {
  it('preserves the loading state', () => {
    render(
      <AdminReportSummaryPanel
        isLoading
        isError={false}
        onRetry={vi.fn()}
      />,
    )

    expect(screen.getByText('Rapor özeti yükleniyor...')).toBeVisible()
  })

  it('preserves the error state and retry action', () => {
    const onRetry = vi.fn()
    render(
      <AdminReportSummaryPanel
        isLoading={false}
        isError
        onRetry={onRetry}
      />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Rapor özeti alınamadı')
    expect(screen.getByText('Rapor verileri yüklenirken bir hata oluştu.')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Tekrar dene' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })
})
