import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { fetchDomainList } from './list'

describe('domain list API', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches the configured endpoint and unwraps the existing items response', async () => {
    const rows = [{ id: 'item-1', name: 'Item' }]
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { items: rows } } as never)

    await expect(fetchDomainList('/companies')).resolves.toEqual(rows)
    expect(get).toHaveBeenCalledWith('/companies')
  })

  it('keeps accepting an array response', async () => {
    const rows = [{ id: 'item-1', name: 'Item' }]
    vi.spyOn(api, 'get').mockResolvedValue({ data: rows } as never)

    await expect(fetchDomainList('/document-types')).resolves.toEqual(rows)
  })
})
