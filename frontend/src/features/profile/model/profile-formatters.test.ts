import { describe, expect, it } from 'vitest'
import { formatUnitDepartment } from './profile-formatters'

describe('formatUnitDepartment', () => {
  it.each([
    ['ADMIN', 'Computer Engineering', 'Üniversite Geneli / Admin'],
    ['ADMINISTRATIVE', 'Computer Engineering', 'Computer Engineering / Bölüm İdari İşler'],
    ['ADMINISTRATIVE', null, 'Üniversite Geneli / Bölüm İdari İşler'],
    ['ACADEMIC', 'Computer Engineering', 'Computer Engineering / Akademik'],
    ['ACADEMIC', null, 'Üniversite Geneli / Akademik'],
    ['STUDENT', 'Computer Engineering', 'Computer Engineering / Öğrenci'],
    ['STUDENT', null, 'Üniversite Geneli / Öğrenci'],
    ['OTHER', 'Central Office', 'Central Office'],
    ['OTHER', null, 'Üniversite Geneli'],
  ])('keeps the existing display for role %s and department %s', (role, department, expected) => {
    expect(formatUnitDepartment(role, department)).toBe(expected)
  })
})
