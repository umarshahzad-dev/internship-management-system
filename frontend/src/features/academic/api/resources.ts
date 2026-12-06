import { api } from '../../../lib/api'

export interface ResourceItem {
  id: string
  departmentId: string
  title: string
  description: string | null
  filePath: string
  mimeType: string
  sizeBytes: number
  uploadedBy: string
  createdAt: string
  updatedAt: string
}

export async function fetchResources(): Promise<ResourceItem[]> {
  const { data } = await api.get<ResourceItem[]>('/academic/resources')
  return data
}

export async function uploadResource(formData: FormData): Promise<void> {
  await api.post('/academic/resources', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

export async function deleteResource(id: string): Promise<void> {
  await api.delete(`/academic/resources/${id}`)
}

export async function downloadResource(id: string): Promise<Blob> {
  const { data } = await api.get<Blob>(`/academic/resources/${id}/download`, {
    responseType: 'blob',
  })
  return data
}
