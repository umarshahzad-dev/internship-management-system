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

function determineLetterGrade(
  score: number,
  scale?: Record<string, [number, number]>,
): string {
  if (!scale) {
    scale = {
      AA: [90, 100],
      BA: [80, 89],
      BB: [70, 79],
      CB: [60, 69],
      CC: [50, 59],
      DC: [40, 49],
      DD: [30, 39],
      FF: [0, 29],
    }
  }

  for (const [letter, range] of Object.entries(scale)) {
    if (score >= range[0] && score <= range[1]) return letter
  }

  return 'FF'
}
