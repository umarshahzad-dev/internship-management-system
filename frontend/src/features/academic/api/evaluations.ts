import { api } from '../../../lib/api'

export interface EvaluationListItem {
  internshipId: string
  studentName: string
  studentNumber: string
  companyName: string
  endDate: string
  employerEvaluationStatus: 'SUBMITTED' | 'PENDING' | 'MANUAL'
  submittedAt: string | null
}

export interface EvaluationDetail {
  internship: {
    id: string
    startDate: string
    endDate: string
    totalDays: number
    status: string
  }
  student: {
    name: string
    number: string
    department: string
  }
  company: {
    name: string
    supervisorName: string
  }
  logs: Array<{
    id: string
    date: string
    department: string
    content: string
    attachmentUrl: string | null
    revisionRequested: boolean
  }>
  evaluation: {
    method: string
    employerName: string
    grades: Record<string, { letter: string; score: number }>
    submittedAt: string | null
    ipAddress?: string | null
  } | null
  documents: {
    basvuruFormuUrl: string
    stajDefteriUrl: string
    sicilFisiUrl: string | null
  }
}

export interface ManualEvaluationInput {
  employerName: string
  grades: Record<string, { letter: string }>
  scannedPdfBase64: string | undefined
  overrideReason?: string
}

export async function fetchEvaluations(
  status: string | undefined,
  page: number,
  limit: number,
) {
  const { data } = await api.get<{
    items: EvaluationListItem[]
    total: number
    page: number
    limit: number
  }>('/academic/evaluations', { params: { status, page, limit } })
  return data
}

export async function fetchEvaluation(internshipId: string): Promise<EvaluationDetail> {
  const { data } = await api.get<EvaluationDetail>(
    `/academic/evaluations/${internshipId}`,
  )
  return data
}

export async function downloadEvaluationDocument(url: string): Promise<Blob> {
  const { data } = await api.get<Blob>(url, { responseType: 'blob' })
  return data
}

export async function finalizeEvaluation(
  internshipId: string,
  result: 'PASS' | 'FAIL',
  note?: string,
): Promise<void> {
  await api.post(`/academic/evaluations/${internshipId}/finalize`, { result, note })
}

export async function requestEvaluationRevision(
  internshipId: string,
  reason: string,
): Promise<void> {
  await api.post(`/academic/evaluations/${internshipId}/request-revision`, { reason })
}

export async function resendEmployerEvaluationLink(
  internshipId: string,
): Promise<{ success: boolean; message: string }> {
  const { data } = await api.post<{ success: boolean; message: string }>(
    `/academic/evaluations/${internshipId}/resend-employer-link`,
  )
  return data
}

export async function submitManualEvaluation(
  internshipId: string,
  input: ManualEvaluationInput,
): Promise<void> {
  await api.post(`/academic/evaluations/${internshipId}/manual-evaluation`, input)
}
