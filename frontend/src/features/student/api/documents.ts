import { api } from '../../../lib/api'
import type { StudentResource } from '../types'

export async function fetchStudentResources(): Promise<StudentResource[]> {
  const { data } = await api.get<StudentResource[]>('/student/resources')
  return data
}

export async function downloadStudentResource(id: string): Promise<Blob> {
  const { data } = await api.get<Blob>(`/student/resources/${id}/download`, {
    responseType: 'blob',
  })
  return data
}

export async function downloadRequiredInternshipDocument(): Promise<Blob> {
  const { data } = await api.get<Blob>('/student/documents/zorunlu-staj-belgesi', {
    responseType: 'blob',
  })
  return data
}

export function getStudentResourceDownloadFallbackUrl(id: string): string {
  return `/api/v1/student/resources/${id}/download`
}

export function getRequiredInternshipDocumentFallbackUrl(): string {
  return '/api/v1/student/documents/zorunlu-staj-belgesi'
}
