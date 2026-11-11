import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { fetchAdminInternship, fetchAdminInternships } from './internships'

describe('admin internships API', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches the list with the existing filters and pagination', async () => {
    const result = { items: [], total: 0 }
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: result } as never)

    await expect(fetchAdminInternships('', 'current', 2)).resolves.toBe(result)
    expect(get).toHaveBeenCalledWith('/admin/internships', {
      params: { status: undefined, term: 'current', page: 2, pageSize: 20 },
    })
  })

  it('fetches a read-only internship detail by its existing path', async () => {
    const result = { id: 'internship-1' }
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: result } as never)

    await expect(fetchAdminInternship('internship-1')).resolves.toBe(result)
    expect(get).toHaveBeenCalledWith('/admin/internships/internship-1')
  })
})
