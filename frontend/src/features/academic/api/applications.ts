import { api } from '../../../lib/api'

export interface ApplicationListItem {
  id: string
  studentNumber: string
  studentName: string
  companyName: string
  startDate: string
  endDate: string
  submittedAt: string | null
  status: string
}

export interface ApplicationDetail {
  id: string
  status: string
  startDate: string
  endDate: string
  createdAt: string
  updatedAt: string
  student: {
    id: string
    name: string
    studentNumber: string
    email: string
  }
  company: {
    id: string
    name: string
    taxNumber: string
    sgkNumber: string | null
    city: string
    contactEmail: string | null
  }
  documents: Array<{
    id: string
    documentTypeId: string
    documentTypeName: string
    originalFilename: string
    status: string
    versionNumber: number
    rejectionReason: string | null
    downloadUrl: string
  }>
  statusHistory: Array<{
    fromStatus: string
    toStatus: string
    reason: string | null
    changedAt: string
  }>
}

export interface ApplicationListParams {
  status: string
  search: string | undefined
  page: number
  limit: number
}

export async function fetchApplications(params: ApplicationListParams) {
  const { data } = await api.get<{
    items: ApplicationListItem[]
    total: number
    page: number
    limit: number
  }>('/academic/applications', { params })
  return data
}

export async function fetchApplication(id: string): Promise<ApplicationDetail> {
  const { data } = await api.get<ApplicationDetail>(`/academic/applications/${id}`)
  return data
}

export async function approveApplication(id: string): Promise<void> {
  await api.post(`/academic/applications/${id}/approve`)
}

export async function rejectApplication(id: string, reason: string): Promise<void> {
  await api.post(`/academic/applications/${id}/reject`, { reason })
}

export async function requestApplicationRevision(
  id: string,
  reason: string,
): Promise<void> {
  await api.post(`/academic/applications/${id}/request-revision`, { reason })
}

export async function downloadApplicationDocument(url: string): Promise<Blob> {
  const cleanUrl = url.replace(/^\/api\/v1/, '')
  const { data } = await api.get<Blob>(cleanUrl, { responseType: 'blob' })
  return data
}
