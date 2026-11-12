import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { EmployerDailyLogsPanel } from './EmployerDailyLogsPanel'

describe('EmployerDailyLogsPanel', () => {
  it('preserves the initial expanded log, preview, date, and attachment link behavior', () => {
    const content = 'A'.repeat(70)
    render(
      <EmployerDailyLogsPanel
        logs={[{
          id: 'log-1',
          logDate: '2026-07-01',
          content,
          attachmentUrl: '/api/v1/public/employer-evaluation/token-1/daily-logs/log-1/attachment',
        }]}
        isLoading={false}
        isError={false}
        error={null}
        onRetry={vi.fn()}
      />,
    )

    expect(screen.getByText(content)).toBeVisible()
    expect(screen.getByText('Gün 1 — 01.07.2026')).toBeVisible()
    const attachment = screen.getByRole('link', { name: 'Ek Belgeyi Görüntüle / İndir' })
    expect(attachment).toHaveAttribute(
      'href',
      '/api/v1/public/employer-evaluation/token-1/daily-logs/log-1/attachment',
    )
  })

  it('collapses a log to its current 60-character preview and expands it again', () => {
    const content = 'B'.repeat(70)
    render(
      <EmployerDailyLogsPanel
        logs={[{ logDate: '2026-07-01', content }]}
        isLoading={false}
        isError={false}
        error={null}
        onRetry={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: /Gün 1 —/ }))
    expect(screen.getByText(`${'B'.repeat(60)}...`)).toBeVisible()
    expect(screen.queryByText(content)).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Gün 1 —/ }))
    expect(screen.getByText(content)).toBeVisible()
  })

  it('forwards the existing daily-log retry callback on error', () => {
    const onRetry = vi.fn()
    render(
      <EmployerDailyLogsPanel
        logs={undefined}
        isLoading={false}
        isError
        error={new Error('Request failed')}
        onRetry={onRetry}
      />,
    )

    expect(screen.getByText('Request failed')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Tekrar dene' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })
})
