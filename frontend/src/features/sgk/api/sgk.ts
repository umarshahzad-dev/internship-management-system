import { api, unwrapPaginated, unwrapPaginatedResult, type PaginatedPayload } from '../../../lib/api'

export type SgkRow = Record<string, unknown>

export interface SgkListQueryParams {
  page?: number
  pageSize?: number
  search?: string
  status?: string
}

export async function fetchSgkRows(): Promise<SgkRow[]> {
  const { data } = await api.get<SgkRow[] | { items: SgkRow[] }>('/sgk')
  return unwrapPaginated(data)
}

export async function fetchSgkPage<T = SgkRow>(
  params: SgkListQueryParams = {},
): Promise<PaginatedPayload<T>> {
  const queryParams: Record<string, unknown> = {}
  if (params.page !== undefined) queryParams.page = params.page
  if (params.pageSize !== undefined) queryParams.pageSize = params.pageSize
  if (params.search?.trim()) queryParams.search = params.search.trim()
  if (params.status?.trim()) queryParams.status = params.status.trim()

  const { data } = await api.get<T[] | Partial<PaginatedPayload<T>>>('/sgk', {
    params: queryParams,
  })
  return unwrapPaginatedResult(data)
}

export function completeSgkProcessing(id: string, file?: File | null) {
  if (file) {
    const formData = new FormData()
    formData.append('file', file)
    return api.post(`/sgk/${id}/complete`, formData)
  }
  return api.post(`/sgk/${id}/complete`)
}

export async function fetchAdministrativeSgkQueue<T>(): Promise<T[]> {
  return fetchAdministrativeSgkRows<T>(200)
}

export async function fetchAdministrativeSgkRows<T>(pageSize: number): Promise<T[]> {
  const { data } = await api.get<T[] | { items: T[] }>('/sgk', {
    params: { pageSize },
  })
  return unwrapPaginated(data)
}

export async function exportAdministrativeSgkQueue(): Promise<Blob> {
  const { data } = await api.get<Blob>('/admin-staff/sgk/export', {
    responseType: 'blob',
  })
  return data
}

export function updateSgkStatus(id: string, status: string) {
  return api.patch(`/sgk/${id}/status`, { status })
}

export function uploadSgkDocument(id: string, formData: FormData) {
  return api.post(`/sgk/${id}/upload`, formData)
}

export async function fetchSgkDocument(id: string): Promise<Blob> {
  const response = await api.get<Blob>(`/sgk/${id}/document`, { responseType: 'blob' })
  return response.data
}
