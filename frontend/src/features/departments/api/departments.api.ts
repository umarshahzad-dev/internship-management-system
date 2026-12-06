import { api, unwrapPaginated } from '../../../lib/api'
export interface DepartmentOption { id: string; name: string; facultyName?: string }
export async function fetchDepartments() { return unwrapPaginated((await api.get<DepartmentOption[] | { items: DepartmentOption[] }>('/departments', { params: { page: 1, pageSize: 100 } })).data) }
export async function fetchDepartmentScopeOptions() {
  const response = await api.get<{ items?: DepartmentOption[] } | DepartmentOption[]>('/departments', {
    params: { pageSize: 100 },
  })
  return unwrapPaginated(response.data)
}
