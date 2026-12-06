import { DomainException } from '../exceptions/domain.exception'

export interface AcademicGradingData {
  academic_criteria?: {
    log_quality?: number
    report?: number
  }
  weights?: {
    employer?: number
    academic?: number
  }
  letter_grade_scale?: Record<string, [number, number]>
}

export interface AcademicScoreCalculation {
  academicScore: number
  finalScore: number
  letterGrade: string
}

export function calculateAcademicScore(
  logQuality: number,
  reportQuality: number,
  employerScore: number,
  gradingData?: AcademicGradingData,
): AcademicScoreCalculation {
  for (const [label, value] of [
    ['logQuality', logQuality],
    ['reportQuality', reportQuality],
    ['employerScore', employerScore],
  ] as const) {
    if (!Number.isFinite(value) || value < 0 || value > 100) {
      throw new DomainException(
        'VALIDATION_ERROR',
        `${label} must be a finite number between 0 and 100`,
      )
    }
  }

  let logWeight = 0.7
  let reportWeight = 0.3

  if (
    gradingData?.academic_criteria?.log_quality !== undefined &&
    gradingData?.academic_criteria?.report !== undefined
  ) {
    logWeight = gradingData.academic_criteria.log_quality / 100
    reportWeight = gradingData.academic_criteria.report / 100
  }

  const academicScore = logQuality * logWeight + reportQuality * reportWeight

  let employerWeight = 0.4
  let academicWeight = 0.6

  if (
    gradingData?.weights?.employer !== undefined &&
    gradingData?.weights?.academic !== undefined
  ) {
    employerWeight = gradingData.weights.employer
    academicWeight = gradingData.weights.academic
  }

  const finalScore = employerScore * employerWeight + academicScore * academicWeight
  const letterGrade = determineLetterGrade(finalScore, gradingData?.letter_grade_scale)

  return { academicScore, finalScore, letterGrade }
}

const DEFAULT_LETTER_GRADE_SCALE: Record<string, [number, number]> = {
  AA: [90, 100],
  BA: [80, 89],
  BB: [70, 79],
  CB: [60, 69],
  CC: [50, 59],
  DC: [40, 49],
  DD: [30, 39],
  FF: [0, 29],
}

function determineLetterGrade(
  score: number,
  scale?: Record<string, [number, number]>,
): string {
  const entries = Object.entries(scale ?? DEFAULT_LETTER_GRADE_SCALE).sort(
    (a, b) => b[1][0] - a[1][0],
  )

  for (let i = 0; i < entries.length; i++) {
    const [letter, [min, max]] = entries[i]
    if (score >= min && score <= max) return letter
    const higherMin = i > 0 ? entries[i - 1][1][0] : undefined
    // Close fractional gaps between adjacent integer brackets (e.g. 89.5 between [80, 89] and [90, 100]).
    if (
      higherMin !== undefined &&
      higherMin === max + 1 &&
      score >= min &&
      score < higherMin
    ) {
      return letter
    }
  }

  return 'FF'
}
