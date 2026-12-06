import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import {
  fetchSystemConfigs,
  removeSystemConfigOverride,
  saveSystemConfig,
} from './system-configs'

describe('system configuration API service', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches public configuration with the current query parameters', async () => {
    const configs = [{ key: 'ACADEMIC_YEAR', value: '2026-2027' }]
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: configs } as never)

    await expect(fetchSystemConfigs({
      isAdmin: false,
      departmentId: '',
      search: 'year',
      page: 1,
      pageSize: 20,
    })).resolves.toMatchObject({ items: configs })

    expect(get).toHaveBeenCalledWith('/system-configs/public', {
      params: { departmentId: undefined, search: 'year', page: 1, pageSize: 20 },
    })
  })

  it('fetches an administrator department override when a department is selected', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { items: [] } } as never)

    await fetchSystemConfigs({
      isAdmin: true,
      departmentId: 'department-1',
      search: '',
      page: 2,
      pageSize: 15,
    })

    expect(get).toHaveBeenCalledWith('/system-configs/resolved', {
      params: { departmentId: 'department-1', search: undefined, page: 2, pageSize: 15 },
    })
  })

  it('fetches administrator-wide configuration without a department', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: [] } as never)

    await fetchSystemConfigs({
      isAdmin: true,
      departmentId: '',
      search: '',
      page: 1,
      pageSize: 20,
    })

    expect(get).toHaveBeenCalledWith('/system-configs/admin', {
      params: { departmentId: undefined, search: undefined, page: 1, pageSize: 20 },
    })
  })

  it('updates department configuration using the existing PUT endpoint and payload', async () => {
    const put = vi.spyOn(api, 'put').mockResolvedValue({ data: {} } as never)

    await saveSystemConfig('department-1', 'ACTIVE_SEMESTER', 'BAHAR')

    expect(put).toHaveBeenCalledWith('/system-configs/override', {
      departmentId: 'department-1',
      key: 'ACTIVE_SEMESTER',
      value: 'BAHAR',
    })
  })

  it('updates global configuration using the encoded PATCH endpoint', async () => {
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: {} } as never)

    await saveSystemConfig('', 'MIN INTERNSHIP DAYS', '20')

    expect(patch).toHaveBeenCalledWith('/system-configs/MIN%20INTERNSHIP%20DAYS', {
      value: '20',
    })
  })

  it('removes a department override using the current query params', async () => {
    const remove = vi.spyOn(api, 'delete').mockResolvedValue({ data: {} } as never)

    await removeSystemConfigOverride('department-1', 'ACTIVE_SEMESTER')

    expect(remove).toHaveBeenCalledWith('/system-configs/override', {
      params: { departmentId: 'department-1', key: 'ACTIVE_SEMESTER' },
    })
  })
})
