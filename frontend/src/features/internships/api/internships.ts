import { api, unwrapPaginated } from '../../../lib/api'
import type { DailyLog, InternshipDetail, InternshipListItem } from '../internship.types'
import type { ApplicationDocument, RequiredDocumentType } from '../model/documents'

export interface CompanyListItem {
  id: string
  name: string
  city?: string | null
  industry?: string | null
  isActive?: boolean
}

export interface EmployerEvaluation {
  employerName: string
  method: string
  grades: Record<string, string>
  comments: string | null
  submittedAt: string
  employerLogsApprovedAt?: string | null
}

export type InternshipAction =
  | 'submit'
  | 'withdraw'
  | 'approve'
  | 'reject'
  | 'request-revision'
  | 'complete'
  | 'finalize'
  | 'transition-to-ongoing'

export async function fetchInternships(departmentId?: string | null): Promise<InternshipListItem[]> {
  const { data } = await api.get<InternshipListItem[] | { items: InternshipListItem[] }>(
    '/internships',
    departmentId ? { headers: { 'X-Department-Id': departmentId } } : undefined,
  )
  return unwrapPaginated(data)
}

export async function fetchCompanies(): Promise<CompanyListItem[]> {
  const { data } = await api.get<CompanyListItem[] | { items: CompanyListItem[] }>('/companies')
  return unwrapPaginated(data)
}

export async function fetchInternship(id: string | undefined): Promise<InternshipDetail> {
  const { data } = await api.get<InternshipDetail>(`/internships/${id}`)
  return data
}

export async function fetchDailyLogs(internshipId: string | undefined): Promise<DailyLog[]> {
  const { data } = await api.get<DailyLog[]>(`/internships/${internshipId}/daily-logs`)
  return data
}

export async function fetchInternshipDocuments(internshipId: string | undefined): Promise<ApplicationDocument[]> {
  const { data } = await api.get<ApplicationDocument[]>(`/internships/${internshipId}/documents`)
  return data
}

export async function fetchRequiredDocumentTypes(): Promise<RequiredDocumentType[]> {
  const { data } = await api.get<RequiredDocumentType[] | { items: RequiredDocumentType[] }>('/document-types')
  return unwrapPaginated(data)
}

export async function fetchEmployerEvaluation(internshipId: string | undefined): Promise<EmployerEvaluation> {
  const { data } = await api.get<EmployerEvaluation>(`/internships/${internshipId}/employer-evaluation`)
  return data
}

export async function fetchFinalGrade(internshipId: string | undefined) {
  const { data } = await api.get<{
    employerScore: number
    academicScore: number
    finalScore: number
    letterGrade: string
  }>(`/internships/${internshipId}/grade`)
  return data
}

export function createDailyLog(
  internshipId: string,
  payload: Pick<DailyLog, 'logDate' | 'content'>,
) {
  return api.post(`/internships/${internshipId}/daily-logs`, payload)
}

export function updateDailyLog(
  id: string,
  payload: { logDate?: string; content?: string },
) {
  return api.patch(`/daily-logs/${id}`, payload)
}

export function postInternshipAction(
  internshipId: string,
  action: InternshipAction,
  payload?: Record<string, unknown>,
) {
  return api.post(`/internships/${internshipId}/${action}`, payload)
}

export async function calculateWorkingDays(
  range: { startDate: string; endDate: string },
): Promise<{ totalDays: number }> {
  const { data } = await api.post<{ totalDays: number }>(
    '/holidays/calculate-working-days',
    { ...range, includeSaturdays: false },
  )
  return data
}
