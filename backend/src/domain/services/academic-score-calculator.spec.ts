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
})
