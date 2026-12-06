import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { fetchDepartmentScopeOptions } from './departments.api'

describe('department API', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches admin scope options with the existing page size and unwraps items', async () => {
    const result = [{ id: 'department-1', name: 'Computer Engineering' }]
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { items: result } } as never)

    await expect(fetchDepartmentScopeOptions()).resolves.toEqual(result)
    expect(get).toHaveBeenCalledWith('/departments', { params: { pageSize: 100 } })
  })
})
