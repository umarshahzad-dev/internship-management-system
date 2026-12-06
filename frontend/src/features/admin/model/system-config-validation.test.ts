import { describe, expect, it } from 'vitest'
import { validateSystemConfigValue } from './system-config-validation'

describe('validateSystemConfigValue', () => {
  it('preserves academic-year and semester validation messages', () => {
    expect(validateSystemConfigValue('ACADEMIC_YEAR', '2026-2027', [])).toBe('')
    expect(validateSystemConfigValue('ACADEMIC_YEAR', '2026', [])).toBe(
      'YYYY-YYYY formatı gerekli',
    )
    expect(validateSystemConfigValue('ACTIVE_SEMESTER', 'BAHAR', [])).toBe('')
    expect(validateSystemConfigValue('ACTIVE_SEMESTER', 'SONBAHAR', [])).toBe(
      'GÜZ, BAHAR veya YAZ girin',
    )
  })

  it('keeps internship-day range and minimum/maximum comparison rules', () => {
    const configs = [
      { key: 'MIN_INTERNSHIP_DAYS', effectiveValue: '20', value: '10' },
      { key: 'MAX_INTERNSHIP_DAYS', value: '30' },
    ]

    expect(validateSystemConfigValue('MIN_INTERNSHIP_DAYS', '1', configs)).toBe('')
    expect(validateSystemConfigValue('MAX_INTERNSHIP_DAYS', '366', configs)).toBe(
      '1-365 arasında sayı girin',
    )
    expect(validateSystemConfigValue('MAX_INTERNSHIP_DAYS', '19', configs)).toBe(
      'Maksimum gün, minimum günden küçük olamaz',
    )
    expect(validateSystemConfigValue('MIN_INTERNSHIP_DAYS', '31', configs)).toBe(
      'Minimum gün, maksimum günü aşamaz',
    )
  })
})
