import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { fetchDashboardOperations } from './dashboard'

describe('dashboard operations API', () => {
  afterEach(() => vi.restoreAllMocks())

  it.each([
    ['ADMIN', '/departments'],
    ['ACADEMIC', '/calendars'],
    ['STUDENT', '/calendars'],
  ] as const)('keeps the existing %s endpoint selection', async (role, endpoint) => {
    const result = [{ id: 'item-1' }]
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { items: result } } as never)

    await expect(fetchDashboardOperations(role)).resolves.toEqual(result)
    expect(get).toHaveBeenCalledWith(endpoint)
  })
})
