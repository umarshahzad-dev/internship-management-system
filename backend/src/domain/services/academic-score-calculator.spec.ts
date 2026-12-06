import { describe, expect, it } from 'vitest'
import { calculateAcademicScore } from './academic-score-calculator'

describe('calculateAcademicScore', () => {
  it('uses the existing default criteria weights, final weights, and letter scale', () => {
    expect(calculateAcademicScore(80, 60, 80)).toEqual({
      academicScore: 74,
      finalScore: 76.4,
      letterGrade: 'BB',
    })
  })

  it('uses configured criteria weights, final weights, and letter ranges', () => {
    expect(
      calculateAcademicScore(80, 60, 80, {
        academic_criteria: { log_quality: 50, report: 50 },
        weights: { employer: 0.2, academic: 0.8 },
        letter_grade_scale: { CUSTOM: [70, 80] },
      }),
    ).toEqual({ academicScore: 70, finalScore: 72, letterGrade: 'CUSTOM' })
  })

  it('keeps default weights when a configured pair is incomplete', () => {
    expect(
      calculateAcademicScore(80, 60, 80, {
        academic_criteria: { log_quality: 50 },
        weights: { employer: 0.2 },
      }),
    ).toEqual({ academicScore: 74, finalScore: 76.4, letterGrade: 'BB' })
  })

  it('returns FF when a supplied scale has no matching range', () => {
    expect(
      calculateAcademicScore(80, 60, 80, {
        letter_grade_scale: { CUSTOM: [0, 10] },
      }).letterGrade,
    ).toBe('FF')
  })

  it('grades fractional boundary scores without falling into FF gaps', () => {
    expect(calculateAcademicScore(100, 100, 100).letterGrade).toBe('AA')
    expect(calculateAcademicScore(90, 90, 90).letterGrade).toBe('AA')
    expect(calculateAcademicScore(89.5, 89.5, 89.5).letterGrade).toBe('BA')
    expect(calculateAcademicScore(79.9, 79.9, 79.9).letterGrade).toBe('BB')
    expect(calculateAcademicScore(69.5, 69.5, 69.5).letterGrade).toBe('CB')
    expect(calculateAcademicScore(59.5, 59.5, 59.5).letterGrade).toBe('CC')
    expect(calculateAcademicScore(49.9, 49.9, 49.9).letterGrade).toBe('DC')
    expect(calculateAcademicScore(39.9, 39.9, 39.9).letterGrade).toBe('DD')
    expect(calculateAcademicScore(29.9, 29.9, 29.9).letterGrade).toBe('FF')
  })

  it('closes fractional gaps for custom adjacent integer brackets', () => {
    expect(
      calculateAcademicScore(89.5, 89.5, 89.5, {
        letter_grade_scale: { AA: [90, 100], BA: [80, 89] },
      }).letterGrade,
    ).toBe('BA')
  })

  it('rejects non-finite and out-of-range score inputs', () => {
    for (const invalid of [Number.NaN, Number.POSITIVE_INFINITY, -0.1, 100.1]) {
      expect(() => calculateAcademicScore(invalid, 80, 80)).toThrow(
        'logQuality must be a finite number between 0 and 100',
      )
      expect(() => calculateAcademicScore(80, invalid, 80)).toThrow(
        'reportQuality must be a finite number between 0 and 100',
      )
      expect(() => calculateAcademicScore(80, 80, invalid)).toThrow(
        'employerScore must be a finite number between 0 and 100',
      )
    }
  })
})
