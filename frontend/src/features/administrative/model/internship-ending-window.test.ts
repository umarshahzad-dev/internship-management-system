import { describe, expect, it } from 'vitest'
import { matchesInternshipEndingWindow } from './internship-ending-window'

describe('matchesInternshipEndingWindow', () => {
  const currentDate = new Date('2026-06-01T12:00:00')

  it('keeps the filter inactive when the configured day range is falsy', () => {
    expect(matchesInternshipEndingWindow('COMPLETED', undefined, 0, currentDate)).toBe(true)
  })

  it('includes the current day and the deadline, but excludes dates outside the window', () => {
    expect(
      matchesInternshipEndingWindow('ONGOING', '2026-06-01T12:00:00', 5, currentDate),
    ).toBe(true)
    expect(
      matchesInternshipEndingWindow('ONGOING', '2026-06-06T12:00:00', 5, currentDate),
    ).toBe(true)
    expect(
      matchesInternshipEndingWindow('ONGOING', '2026-06-07T12:00:00', 5, currentDate),
    ).toBe(false)
    expect(
      matchesInternshipEndingWindow('ONGOING', '2026-05-31T12:00:00', 5, currentDate),
    ).toBe(false)
  })

  it('excludes non-ongoing internships and rows without an end date', () => {
    expect(
      matchesInternshipEndingWindow('COMPLETED', '2026-06-03T12:00:00', 5, currentDate),
    ).toBe(false)
    expect(matchesInternshipEndingWindow('ONGOING', undefined, 5, currentDate)).toBe(false)
  })
})
