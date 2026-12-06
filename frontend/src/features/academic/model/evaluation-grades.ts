export const CRITERIA_LABELS: Record<string, string> = {
  attendance: '1. Devam Durumu',
  effort: '2. Çalışma Gayreti ve İlgisi',
  timeliness: '3. Görevleri Zamanında Yapma',
  conduct: '4. İş Yeri Kurallarına Uyum ve Davranış',
  teamwork: '5. Ekip Çalışmasına Yatkınlık',
  ethics: '6. Mesleki ve Etik Sorumluluk',
  self_improvement: '7. Kendini Geliştirme İsteği',
}

export const LETTER_TO_SCORE: Record<string, number> = {
  A: 5,
  B: 4,
  C: 3,
  D: 2,
  E: 1,
}

export function formatGrade(gradeValue: unknown): string {
  if (!gradeValue) return '—'
  if (typeof gradeValue === 'string') {
    const letter = gradeValue.toUpperCase()
    const score = LETTER_TO_SCORE[letter] ?? '?'
    return `${letter} (${score} Puan)`
  }
  if (typeof gradeValue === 'object' && gradeValue !== null) {
    const val = gradeValue as { letter?: string; score?: number }
    const letter = val.letter || '—'
    const score = val.score ?? (LETTER_TO_SCORE[letter] ?? '?')
    return `${letter} (${score} Puan)`
  }
  if (typeof gradeValue === 'number') {
    return `${gradeValue} Puan`
  }
  return String(gradeValue)
}

export const GRADE_OPTIONS = [
  { value: 'A', label: 'A (Pekiyi - 5)' },
  { value: 'B', label: 'B (İyi - 4)' },
  { value: 'C', label: 'C (Orta - 3)' },
  { value: 'D', label: 'D (Geçer - 2)' },
  { value: 'E', label: 'E (Yetersiz - 1)' },
]
