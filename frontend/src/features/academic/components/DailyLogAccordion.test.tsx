import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DailyLogAccordion } from './DailyLogAccordion'

const logs = [
  {
    id: 'log-1',
    date: '2026-06-01T00:00:00.000Z',
    department: 'Engineering',
    content: `${'A'.repeat(60)} B`,
    attachmentUrl: '/files/log-1.pdf',
    revisionRequested: true,
  },
]

describe('DailyLogAccordion', () => {
  it('shows the existing empty state', () => {
    render(<DailyLogAccordion logs={[]} expandedLogs={{}} onToggle={vi.fn()} />)

    expect(screen.getByText('Günlük Staj Defteri Kayıtları (0 Gün)')).toBeVisible()
    expect(screen.getByText('Henüz günlük girilmemiş.')).toBeVisible()
  })

  it('shows the collapsed preview and asks the owner to toggle the row', () => {
    const onToggle = vi.fn()
    render(<DailyLogAccordion logs={logs} expandedLogs={{}} onToggle={onToggle} />)

    expect(screen.getByText('Gün 1 — 01.06.2026')).toBeVisible()
    expect(screen.getByText('Revizyon İstendi')).toBeVisible()
    expect(screen.getByText('Ek')).toBeVisible()
    expect(screen.getByText(`${'A'.repeat(60)}...`)).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: /Gün 1/ }))

    expect(onToggle).toHaveBeenCalledWith(0)
  })

  it('shows full log text and its attachment when the owner marks it expanded', () => {
    render(<DailyLogAccordion logs={logs} expandedLogs={{ 0: true }} onToggle={vi.fn()} />)

    expect(screen.getByText(`${'A'.repeat(60)} B`)).toBeVisible()
    const attachment = screen.getByRole('link', { name: 'Ek Belgeyi Görüntüle / İndir' })
    expect(attachment).toHaveAttribute('href', '/files/log-1.pdf')
    expect(attachment).toHaveAttribute('target', '_blank')
  })
})
