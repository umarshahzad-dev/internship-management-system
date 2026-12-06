import { describe, expect, it } from 'vitest'
import { toDateOnly } from './date-only.mapper'

describe('toDateOnly', () => {
  it('serializes Date values using the existing UTC ISO date', () => {
    expect(toDateOnly(new Date('2026-11-13T23:45:00.000Z'))).toBe('2026-11-13')
  })

  it('keeps the first ten characters of string values', () => {
    expect(toDateOnly('2026-11-13T23:45:00.000Z')).toBe('2026-11-13')
    expect(toDateOnly('custom-date-value')).toBe('custom-dat')
  })

  it('returns an empty string for missing and empty values', () => {
    expect(toDateOnly(null)).toBe('')
    expect(toDateOnly(undefined)).toBe('')
    expect(toDateOnly('')).toBe('')
  })
})
