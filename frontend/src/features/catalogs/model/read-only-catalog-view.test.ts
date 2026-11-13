import { describe, expect, it } from 'vitest'
import { buildReadOnlyCatalogView } from './read-only-catalog-view'

describe('buildReadOnlyCatalogView', () => {
  it('filters all row values with the existing Turkish-locale comparison', () => {
    const result = buildReadOnlyCatalogView({
      records: [
        { id: 'izmir', name: 'İzmir Teknoloji' },
        { id: 'konya', name: 'Konya Teknoloji' },
      ],
      search: 'İZMİR',
      sort: 'name',
      page: 1,
      pageSize: 20,
    })

    expect(result.rows.map((row) => row.id)).toEqual(['izmir'])
  })

  it('uses Turkish numeric sorting before slicing the requested page', () => {
    const result = buildReadOnlyCatalogView({
      records: [
        { id: 'ten', name: 'Firma 10' },
        { id: 'two', name: 'Firma 2' },
        { id: 'three', name: 'Firma 3' },
      ],
      search: '',
      sort: 'name',
      page: 2,
      pageSize: 1,
    })

    expect(result.rows.map((row) => row.id)).toEqual(['two', 'three', 'ten'])
    expect(result.pageRows.map((row) => row.id)).toEqual(['three'])
    expect(result.totalPages).toBe(3)
  })

  it('keeps one page and an empty row slice when the filter has no results', () => {
    const result = buildReadOnlyCatalogView({
      records: [{ id: 'company-1', name: 'Konya Teknoloji' }],
      search: 'bulunmayan',
      sort: 'name',
      page: 1,
      pageSize: 20,
    })

    expect(result.rows).toEqual([])
    expect(result.pageRows).toEqual([])
    expect(result.totalPages).toBe(1)
  })
})
