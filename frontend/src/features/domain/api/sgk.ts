import { api, unwrapPaginated } from '../../../lib/api'

export type SgkRow = Record<string, unknown>

export async function fetchSgkRows(): Promise<SgkRow[]> {
  const { data } = await api.get<SgkRow[] | { items: SgkRow[] }>('/sgk')
  return unwrapPaginated(data)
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
