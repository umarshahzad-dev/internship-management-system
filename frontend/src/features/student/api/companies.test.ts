import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { fetchStudentCompanies } from './companies'

describe('student companies API', () => {
  afterEach(() => vi.restoreAllMocks())

  it('uses the existing serialized filter query string', async () => {
    const result = { items: [], total: 0, page: 2, pageSize: 12, totalPages: 0 }
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: result } as never)

    await expect(
      fetchStudentCompanies('page=2&limit=12&search=Konya&city=Sel%C3%A7uklu'),
    ).resolves.toBe(result)
    expect(get).toHaveBeenCalledWith(
      '/student/companies?page=2&limit=12&search=Konya&city=Sel%C3%A7uklu',
    )
  })
})
