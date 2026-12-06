import { api, unwrapPaginatedResult } from '../../../lib/api'

export interface SystemConfig {
  key: string
  value?: string
  globalValue?: string
  effectiveValue?: string
  description?: string
  isOverridden?: boolean
}

export interface FetchSystemConfigsInput {
  isAdmin: boolean
  departmentId: string
  search: string
  page: number
  pageSize: number
}

export async function fetchSystemConfigs(input: FetchSystemConfigsInput) {
  let endpoint = '/system-configs/public'
  if (input.isAdmin && input.departmentId) {
    endpoint = '/system-configs/resolved'
  } else if (input.isAdmin) {
    endpoint = '/system-configs/admin'
  }

  const { data } = await api.get<
    SystemConfig[] | { items: SystemConfig[]; total: number; page: number; pageSize: number }
  >(endpoint, {
    params: {
      departmentId: input.departmentId || undefined,
      search: input.search || undefined,
      page: input.page,
      pageSize: input.pageSize,
    },
  })

  return unwrapPaginatedResult(data)
}

export function saveSystemConfig(
  departmentId: string,
  key: string,
  value: string,
) {
  if (departmentId) {
    return api.put('/system-configs/override', { departmentId, key, value })
  }

  return api.patch(`/system-configs/${encodeURIComponent(key)}`, { value })
}

export function removeSystemConfigOverride(departmentId: string, key: string) {
  return api.delete('/system-configs/override', {
    params: { departmentId, key },
  })
}
