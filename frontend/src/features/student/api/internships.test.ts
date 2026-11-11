import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { fetchStudentInternships } from './internships'

describe('student internships API', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches the existing page and limit query-string contract', async () => {
    const result = { data: [], meta: { total: 0, page: 2, limit: 10, totalPages: 0 } }
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: result } as never)

    await expect(fetchStudentInternships(2, 10)).resolves.toBe(result)
    expect(get).toHaveBeenCalledWith('/student/internships?page=2&limit=10')
  })
})
