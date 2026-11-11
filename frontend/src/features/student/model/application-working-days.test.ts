import { describe, expect, it } from 'vitest'
import { calculateApplicationWorkingDays } from './application-working-days'

describe('calculateApplicationWorkingDays', () => {
  it('counts weekdays inclusively and excludes normalized holiday dates', () => {
    expect(calculateApplicationWorkingDays('2026-07-13', '2026-07-19', [
      { date: '2026-07-15T00:00:00.000Z' },
    ])).toBe(4)
  })

  it('returns zero for missing or reversed date ranges', () => {
    expect(calculateApplicationWorkingDays('', '2026-07-19', [])).toBe(0)
    expect(calculateApplicationWorkingDays('2026-07-19', '', [])).toBe(0)
    expect(calculateApplicationWorkingDays('2026-07-19', '2026-07-13', [])).toBe(0)
  })

  it('counts all weekdays when there are no holidays', () => {
    expect(calculateApplicationWorkingDays('2026-07-13', '2026-07-17', [])).toBe(5)
  })
})
