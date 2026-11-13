import { describe, expect, it } from 'vitest'
import { paginate } from './paginate'

describe('paginate', () => {
  const items = Array.from({ length: 25 }, (_, index) => index + 1)

  it('uses the existing default page and page size', () => {
    expect(paginate(items)).toEqual({
      items: items.slice(0, 20),
      page: 1,
      pageSize: 20,
      total: 25,
    })
  })

  it('parses page values and returns the requested slice', () => {
    expect(paginate(items, '2', '10')).toEqual({
      items: items.slice(10, 20),
      page: 2,
      pageSize: 10,
      total: 25,
    })
  })

  it('preserves the current fallback and minimum rules for invalid and zero values', () => {
    expect(paginate(items, 'invalid', '0')).toEqual({
      items: items.slice(0, 20),
      page: 1,
      pageSize: 20,
      total: 25,
    })
    expect(paginate(items, '-3', '-5')).toEqual({
      items: items.slice(0, 1),
      page: 1,
      pageSize: 1,
      total: 25,
    })
  })

  it('caps page size at one hundred and reports total items independently of the slice', () => {
    const manyItems = Array.from({ length: 125 }, (_, index) => index + 1)

    expect(paginate(manyItems, '2', '500')).toEqual({
      items: manyItems.slice(100, 200),
      page: 2,
      pageSize: 100,
      total: 125,
    })
  })
})
