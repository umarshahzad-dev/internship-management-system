import { describe, expect, it } from 'vitest'
import { getAdministrativeDashboardSummary } from './dashboard-summary'

describe('getAdministrativeDashboardSummary', () => {
  it('preserves the existing pending-row condition and active status count', () => {
    const rows = [
      { id: 'pending', status: 'PENDING' },
      { id: 'active', status: 'ACTIVE', internshipStatus: 'ONGOING' },
      { id: 'approved-sgk', status: 'ACTIVE', internshipStatus: 'APPROVED_PENDING_SGK' },
    ]

    const summary = getAdministrativeDashboardSummary(rows, new Date('2026-06-01T12:00:00.000Z'))

    expect(summary.pendingRows.map((row) => row.id)).toEqual(['pending', 'approved-sgk'])
    expect(summary.pendingCount).toBe(2)
    expect(summary.activeCount).toBe(1)
  })

  it('counts end dates inclusively from now through exactly 14 days', () => {
    const now = new Date('2026-06-01T12:00:00.000Z')
    const after14Days = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000)
    const rows = [
      { id: 'now', endDate: now.toISOString() },
      { id: 'within-window', endDate: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString() },
      { id: 'at-boundary', endDate: after14Days.toISOString() },
      { id: 'past', endDate: new Date(now.getTime() - 1).toISOString() },
      { id: 'after-boundary', endDate: new Date(after14Days.getTime() + 1).toISOString() },
      { id: 'missing' },
      { id: 'invalid', endDate: 'not-a-date' },
    ]

    expect(getAdministrativeDashboardSummary(rows, now).upcomingEndingCount).toBe(3)
  })
})
