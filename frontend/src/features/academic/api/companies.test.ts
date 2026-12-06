import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { fetchAcademicCompanies } from './companies'

describe('academic companies API', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches the existing company roster with normalized search and pagination', async () => {
    const result = { items: [], total: 0, page: 1, limit: 15 }
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: result } as never)

    await expect(fetchAcademicCompanies('  Konya  ', 1, 15)).resolves.toBe(result)
    expect(get).toHaveBeenCalledWith('/academic/companies', {
      params: { search: 'Konya', page: 1, limit: 15 },
    })
  })
})
