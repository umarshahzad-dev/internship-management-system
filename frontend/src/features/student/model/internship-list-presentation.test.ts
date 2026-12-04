import { describe, expect, it } from 'vitest'
import { getInternshipListStatusPresentation } from './internship-list-presentation'

describe('getInternshipListStatusPresentation', () => {
  it('maps completed and rejected internships to their existing result labels', () => {
    expect(getInternshipListStatusPresentation('COMPLETED')).toEqual({
      badgeClassName: 'bg-emerald-100 text-emerald-800',
      resultLabel: 'BAŞARILI (PASS)',
      resultClassName: 'font-bold text-emerald-700',
    })
    expect(getInternshipListStatusPresentation('REJECTED')).toEqual({
      badgeClassName: 'bg-rose-100 text-rose-800',
      resultLabel: 'BAŞARISIZ (FAIL)',
      resultClassName: 'font-bold text-rose-700',
    })
  })

  it('preserves the existing badge classes and in-progress result for other statuses', () => {
    expect(getInternshipListStatusPresentation('ONGOING')).toEqual({
      badgeClassName: 'bg-blue-100 text-blue-800',
      resultLabel: 'Devam Ediyor',
      resultClassName: 'text-gray-400',
    })
    expect(getInternshipListStatusPresentation('REVISION_REQUESTED').badgeClassName)
      .toBe('bg-amber-100 text-amber-800')
    expect(getInternshipListStatusPresentation('WITHDRAWN')).toEqual({
      badgeClassName: 'bg-gray-100 text-gray-600',
      resultLabel: 'Geri Çekildi',
      resultClassName: 'font-medium text-gray-500',
    })
    expect(getInternshipListStatusPresentation('UNKNOWN').badgeClassName)
      .toBe('bg-gray-100 text-gray-700')
    expect(getInternshipListStatusPresentation('UNKNOWN').resultLabel).toBe('Devam Ediyor')
  })
})
