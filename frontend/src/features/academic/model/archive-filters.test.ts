import { describe, expect, it } from 'vitest'
import { buildArchiveFilterParams } from './archive-filters'

describe('buildArchiveFilterParams', () => {
  it('trims text filters and omits blank search, term, and the all-results option', () => {
    expect(
      buildArchiveFilterParams({ search: '   ', result: 'ALL', termId: '  ' }),
    ).toEqual({ search: undefined, result: undefined, termId: undefined })
  })

  it('preserves nonblank filter values and selected pass or fail results', () => {
    expect(
      buildArchiveFilterParams({ search: '  Ada  ', result: 'PASS', termId: '  2025  ' }),
    ).toEqual({ search: 'Ada', result: 'PASS', termId: '2025' })

    expect(
      buildArchiveFilterParams({ search: '', result: 'FAIL', termId: '' }),
    ).toEqual({ search: undefined, result: 'FAIL', termId: undefined })
  })
})
