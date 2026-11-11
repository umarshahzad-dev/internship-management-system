import { describe, expect, it } from 'vitest'
import { getSgkStatusOptions, resolveSgkRowStatus } from './status'

describe('SGK status presentation', () => {
  it.each([
    ['PENDING', [
      { value: 'PENDING', label: 'Bekliyor' },
      { value: 'SUBMITTED', label: 'Gönderildi' },
    ]],
    ['SUBMITTED', [
      { value: 'SUBMITTED', label: 'Gönderildi' },
      { value: 'ACTIVE', label: 'Aktif' },
    ]],
    ['ACTIVE', [{ value: 'ACTIVE', label: 'Aktif' }]],
    ['UNKNOWN', [
      { value: 'PENDING', label: 'Bekliyor' },
      { value: 'SUBMITTED', label: 'Gönderildi' },
      { value: 'ACTIVE', label: 'Aktif' },
    ]],
  ])('keeps the existing options for %s', (status, options) => {
    expect(getSgkStatusOptions(status)).toEqual(options)
  })

  it('uses an override first, then the row status, then PENDING', () => {
    expect(resolveSgkRowStatus({ id: 10, status: 'ACTIVE' }, { '10': 'SUBMITTED' })).toBe('SUBMITTED')
    expect(resolveSgkRowStatus({ id: 'two', status: 'ACTIVE' }, {})).toBe('ACTIVE')
    expect(resolveSgkRowStatus({ id: 'three', status: null }, {})).toBe('PENDING')
  })
})
