import { describe, expect, it } from 'vitest'
import type { SystemConfigData } from '../ports/system-config.repository.port'
import { validateSystemConfigValue } from './system-config-validation'

function config(key: string, value: string): SystemConfigData {
  return {
    key,
    value,
    description: '',
    isPublic: true,
    updatedAt: new Date('2030-01-01T00:00:00.000Z'),
  }
}

describe('validateSystemConfigValue', () => {
  it('preserves the academic year and semester formats', () => {
    expect(validateSystemConfigValue('ACADEMIC_YEAR', '2030-2031')).toBeNull()
    expect(validateSystemConfigValue('ACADEMIC_YEAR', '2030-31')).toBe(
      'ACADEMIC_YEAR değeri geçersiz',
    )
    for (const semester of ['GÜZ', 'BAHAR', 'YAZ']) {
      expect(validateSystemConfigValue('ACTIVE_SEMESTER', semester)).toBeNull()
    }
    expect(validateSystemConfigValue('ACTIVE_SEMESTER', 'Bahar')).toBe(
      'ACTIVE_SEMESTER değeri geçersiz',
    )
  })

  it('preserves the inclusive integer range for internship-day settings', () => {
    for (const value of ['1', '365']) {
      expect(validateSystemConfigValue('MIN_INTERNSHIP_DAYS', value)).toBeNull()
      expect(validateSystemConfigValue('MAX_INTERNSHIP_DAYS', value)).toBeNull()
    }

    for (const key of ['MIN_INTERNSHIP_DAYS', 'MAX_INTERNSHIP_DAYS']) {
      for (const value of ['0', '366', '1.5', '-1']) {
        expect(validateSystemConfigValue(key, value)).toBe(
          `${key} değeri geçersiz`,
        )
      }
    }
  })

  it('preserves cross-field day limits and their existing error messages', () => {
    expect(
      validateSystemConfigValue('MAX_INTERNSHIP_DAYS', '5', [
        config('MIN_INTERNSHIP_DAYS', '6'),
      ]),
    ).toBe('MAX_INTERNSHIP_DAYS, MIN_INTERNSHIP_DAYS değerinden küçük olamaz')
    expect(
      validateSystemConfigValue('MIN_INTERNSHIP_DAYS', '9', [
        config('MAX_INTERNSHIP_DAYS', '8'),
      ]),
    ).toBe('MIN_INTERNSHIP_DAYS, MAX_INTERNSHIP_DAYS değerini aşamaz')
    expect(
      validateSystemConfigValue('MAX_INTERNSHIP_DAYS', '6', [
        config('MIN_INTERNSHIP_DAYS', '6'),
      ]),
    ).toBeNull()
  })

  it('continues to allow unrecognized configuration keys', () => {
    expect(validateSystemConfigValue('CUSTOM_SETTING', 'any value')).toBeNull()
  })
})
