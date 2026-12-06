import { describe, expect, it } from 'vitest'
import { matchesAdministrativeSgkSearch } from './administrative-sgk-search'

describe('matchesAdministrativeSgkSearch', () => {
  const row = {
    studentName: 'İpek Yılmaz',
    studentNumber: '2026001',
    companyName: 'Örnek Teknoloji',
  }

  it('searches student name, number, and company using Turkish locale casing', () => {
    expect(matchesAdministrativeSgkSearch(row, 'ipek')).toBe(true)
    expect(matchesAdministrativeSgkSearch(row, '2026001')).toBe(true)
    expect(matchesAdministrativeSgkSearch(row, 'TEKNOLOJİ')).toBe(true)
  })

  it('keeps the existing empty-query and missing-field behavior', () => {
    expect(matchesAdministrativeSgkSearch({}, '  ')).toBe(true)
    expect(matchesAdministrativeSgkSearch({}, 'not found')).toBe(false)
  })
})
