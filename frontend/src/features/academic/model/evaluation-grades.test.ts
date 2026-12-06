import { describe, expect, it } from 'vitest'
import {
  CRITERIA_LABELS,
  formatGrade,
  GRADE_OPTIONS,
  LETTER_TO_SCORE,
} from './evaluation-grades'

describe('academic evaluation grade presentation', () => {
  it('keeps the existing criterion labels and order', () => {
    expect(Object.entries(CRITERIA_LABELS)).toEqual([
      ['attendance', '1. Devam Durumu'],
      ['effort', '2. Çalışma Gayreti ve İlgisi'],
      ['timeliness', '3. Görevleri Zamanında Yapma'],
      ['conduct', '4. İş Yeri Kurallarına Uyum ve Davranış'],
      ['teamwork', '5. Ekip Çalışmasına Yatkınlık'],
      ['ethics', '6. Mesleki ve Etik Sorumluluk'],
      ['self_improvement', '7. Kendini Geliştirme İsteği'],
    ])
  })

  it('keeps the existing letter to numeric score mapping and selection labels', () => {
    expect(LETTER_TO_SCORE).toEqual({ A: 5, B: 4, C: 3, D: 2, E: 1 })
    expect(GRADE_OPTIONS).toEqual([
      { value: 'A', label: 'A (Pekiyi - 5)' },
      { value: 'B', label: 'B (İyi - 4)' },
      { value: 'C', label: 'C (Orta - 3)' },
      { value: 'D', label: 'D (Geçer - 2)' },
      { value: 'E', label: 'E (Yetersiz - 1)' },
    ])
  })

  it.each([
    [null, '—'],
    ['', '—'],
    ['a', 'A (5 Puan)'],
    ['unknown', 'UNKNOWN (? Puan)'],
    [{ letter: 'B' }, 'B (4 Puan)'],
    [{ letter: 'A', score: 0 }, 'A (0 Puan)'],
    [{ score: 2 }, '— (2 Puan)'],
    [4, '4 Puan'],
    [true, 'true'],
  ])('formats %s using the existing output', (input, expected) => {
    expect(formatGrade(input)).toBe(expected)
  })
})
