import { describe, expect, it } from 'vitest'
import type { ExpectedWorkingDay } from '../types'
import { groupLogbookDaysByWeek } from './logbook-weeks'

function createDay(overrides: Partial<ExpectedWorkingDay> = {}): ExpectedWorkingDay {
  return {
    dayNumber: 1,
    date: '2026-08-03',
    id: null,
    isFilled: false,
    isRevisionFlagged: false,
    revisionNote: null,
    department: null,
    content: '',
    attachmentStorageKey: null,
    ...overrides,
  }
}

describe('groupLogbookDaysByWeek', () => {
  it('returns no groups when there are no working days', () => {
    expect(groupLogbookDaysByWeek([])).toEqual([])
  })

  it('preserves day order and records fill counts and revision flags within a week', () => {
    const days = [
      createDay({ dayNumber: 1, date: '2026-08-03', isFilled: true }),
      createDay({ dayNumber: 2, date: '2026-08-05', isRevisionFlagged: true }),
    ]

    expect(groupLogbookDaysByWeek(days)).toEqual([{
      weekIndex: 1,
      label: '1. Hafta',
      dateRange: '2026-08-03',
      days: [
        { day: days[0], originalIndex: 0 },
        { day: days[1], originalIndex: 1 },
      ],
      filledCount: 1,
      hasRevision: true,
    }])
  })

  it('starts a new numbered group when the input moves to the next calendar week', () => {
    const days = [
      createDay({ dayNumber: 1, date: '2026-08-07' }),
      createDay({ dayNumber: 2, date: '2026-08-10', isFilled: true }),
    ]

    const groups = groupLogbookDaysByWeek(days)

    expect(groups).toHaveLength(2)
    expect(groups.map(({ weekIndex, label, dateRange, filledCount }) => ({
      weekIndex,
      label,
      dateRange,
      filledCount,
    }))).toEqual([
      { weekIndex: 1, label: '1. Hafta', dateRange: '2026-08-03', filledCount: 0 },
      { weekIndex: 2, label: '2. Hafta', dateRange: '2026-08-10', filledCount: 1 },
    ])
    expect(groups[1].days[0].originalIndex).toBe(1)
  })
})
