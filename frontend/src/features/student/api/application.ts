import { api } from '../../../lib/api'
import type { StudentCompany, StudentInternshipDetail } from '../types'

export interface StudentApplicationDocumentType {
  id: string
  name: string
  description?: string
  isRequired: boolean
  source: string
}

export interface StudentApplicationCalendar {
  terms?: Array<{
    id: string
    termName: string
    applicationStart: string
    applicationEnd: string
    internshipStart: string
    internshipEnd: string
  }>
  holidays: { date: string }[]
  activeWindow?: {
    id?: string
    termName: string
    applicationStart: string
    applicationEnd: string
    internshipStart?: string
    internshipEnd?: string
  } | null
}

export interface StudentApplicationProfile {
  department?: string
  minInternshipDays?: number
  maxInternshipDays?: number
}

export async function fetchStudentCompanies(): Promise<StudentCompany[]> {
  const { data } = await api.get<{ items?: StudentCompany[]; data?: StudentCompany[] }>(
    '/student/companies?limit=100',
  )
  return data?.items ?? data?.data ?? []
}

export async function fetchStudentApplicationCalendar(): Promise<StudentApplicationCalendar> {
  const { data } = await api.get<StudentApplicationCalendar>('/student/calendar')
  return data
}

export async function fetchStudentApplicationDocumentTypes(): Promise<StudentApplicationDocumentType[]> {
  const { data } = await api.get<
    { items?: StudentApplicationDocumentType[] } | StudentApplicationDocumentType[]
  >('/document-types')
  return Array.isArray(data) ? data : (data?.items ?? [])
}

export async function fetchStudentApplicationProfile(): Promise<StudentApplicationProfile> {
  const { data } = await api.get<StudentApplicationProfile>('/student/profile')
  return data
}

export async function fetchStudentApplicationInternship(id: string): Promise<StudentInternshipDetail> {
  const { data } = await api.get<StudentInternshipDetail>(`/student/internships/${id}`)
  return data
}

export async function saveStudentApplicationDraft(
  internshipId: string | null,
  payload: Record<string, unknown>,
): Promise<{ id: string }> {
  if (internshipId) {
    const { data } = await api.patch<{ id: string }>(
      `/student/internships/${internshipId}/draft`,
      payload,
    )
    return { id: data.id }
  }

  const { data } = await api.post<{ id: string }>('/student/internships/draft', payload)
  return { id: data.id }
}

export async function createStudentApplicationDraft(
  payload: Record<string, unknown>,
): Promise<{ id: string }> {
  const { data } = await api.post<{ id: string }>('/student/internships/draft', payload)
  return { id: data.id }
}

export async function submitStudentApplication(id: string): Promise<unknown> {
  const { data } = await api.post(`/student/internships/${id}/submit`)
  return data
}

export async function uploadStudentApplicationDocument(
  internshipId: string,
  documentTypeId: string,
  file: File,
): Promise<unknown> {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('documentTypeId', documentTypeId)

  const { data } = await api.post(
    `/student/internships/${internshipId}/documents`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  )
  return data
}

export function deleteStudentApplicationDocument(internshipId: string, documentId: string) {
  return api.delete(`/student/internships/${internshipId}/documents/${documentId}`)
}
