import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { fetchReadOnlyCatalog } from './catalogs'

describe('read-only catalog API', () => {
  afterEach(() => vi.restoreAllMocks())

  it.each(['/companies', '/document-types', '/calendars', '/holidays'])(
    'fetches and unwraps the configured %s catalog',
    async (endpoint) => {
      const rows = [{ id: 'item-1', name: 'Item' }]
      const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { items: rows } } as never)

      await expect(fetchReadOnlyCatalog(endpoint)).resolves.toEqual(rows)
      expect(get).toHaveBeenCalledWith(endpoint)
    },
  )
})
