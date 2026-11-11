import { api, unwrapPaginated, unwrapPaginatedResult } from '../../../lib/api'

export type AdminOperationsMode = 'users' | 'departments'
export type AdminOperationRow = Record<string, unknown>

export interface FetchAdminOperationsInput {
  search: string
  role: string
  departmentId: string
  page: number
  pageSize: number
  sortBy: string
  sortDir: string
}

export async function fetchAdminOperations(
  mode: AdminOperationsMode,
  input: FetchAdminOperationsInput,
) {
  const { data } = await api.get<
    AdminOperationRow[] | { items: AdminOperationRow[]; total: number; page: number; pageSize: number }
  >(`/${mode}`, {
    params: {
      search: input.search || undefined,
      role: input.role || undefined,
      departmentId: input.departmentId || undefined,
      page: input.page,
      pageSize: input.pageSize,
      sortBy: input.sortBy || undefined,
      sortDir: input.sortDir,
    },
  })
  return unwrapPaginatedResult(data)
}

export async function fetchAdminOperationDepartments(): Promise<AdminOperationRow[]> {
  const { data } = await api.get<AdminOperationRow[]>('/departments', {
    params: { page: 1, pageSize: 100 },
  })
  return unwrapPaginated(data)
}

export async function fetchAdminUser(id: string): Promise<AdminOperationRow> {
  const { data } = await api.get<AdminOperationRow>(`/users/${id}`)
  return data
}

export function createAdminOperation(mode: AdminOperationsMode, payload: AdminOperationRow) {
  return api.post(`/${mode}`, payload)
}

export function updateAdminOperation(
  mode: AdminOperationsMode,
  id: string,
  payload: AdminOperationRow,
) {
  return api.patch(`/${mode}/${id}`, payload)
}

export function deleteAdminDepartment(id: string) {
  return api.delete(`/departments/${id}`)
}

export function importAdminUsers(formData: FormData) {
  return api.post('/users/import', formData)
}

export async function fetchAdminUserCsvTemplate(): Promise<Blob> {
  const response = await api.get<Blob>('/users/template-csv', { responseType: 'blob' })
  return response.data
}

export function updateAdminUserActiveStatus(id: string, isActive: boolean) {
  return api.patch(`/users/${id}`, { isActive })
}
