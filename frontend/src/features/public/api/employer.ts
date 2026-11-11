import { publicApi } from '../../../lib/api'

export interface EmployerEvaluationContext {
  valid: true
  internshipId: string
  studentName: string
  companyName: string
  startDate: string
  endDate: string
}

export interface EmployerDailyLog {
  id?: string
  logDate: string
  content: string
  department?: string | null
  attachmentUrl?: string | null
}

export interface EmployerEvaluationSubmissionResult {
  employerLogsApprovedAt?: string
  submittedAt?: string
}

export function fetchEmployerEvaluationContext(token: string): Promise<EmployerEvaluationContext> {
  return publicApi
    .get<EmployerEvaluationContext>('/employer-evaluation/validate', { params: { token } })
    .then(({ data }) => data)
}

export function fetchEmployerDailyLogs(token: string): Promise<EmployerDailyLog[]> {
  return publicApi
    .get<EmployerDailyLog[]>('/employer-evaluation/daily-logs', { params: { token } })
    .then(({ data }) => data)
}

export async function submitEmployerEvaluation(payload: {
  token: string
  employerName: string
  grades: Record<string, string>
  comments: string | null
}): Promise<EmployerEvaluationSubmissionResult> {
  const { data } = await publicApi.post<EmployerEvaluationSubmissionResult>(
    '/employer-evaluation/submit',
    payload,
  )
  return data
}

export function approveEmployerInternship(payload: {
  token: string
  sgkNumber: string | undefined
  iban: string | undefined
}) {
  return publicApi.post('/public/internship/employer-approve', payload)
}
