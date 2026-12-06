import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { fetchAcademicDashboardStats } from './dashboard'

describe('academic dashboard API', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches dashboard counters from the existing endpoint', async () => {
    const result = {
      pendingApplications: 2,
      pendingEvaluations: 3,
      revisionRequested: 1,
      activeInternships: 4,
    }
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: result } as never)

    await expect(fetchAcademicDashboardStats()).resolves.toBe(result)
    expect(get).toHaveBeenCalledWith('/academic/dashboard')
  })
})
