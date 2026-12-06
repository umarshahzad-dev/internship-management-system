import { api } from '../../../lib/api'

export interface EmployerEvaluationLinkResponse {
  link?: string
  token?: string
}

export interface ManualEmployerEvaluationPayload {
  employerName: string
  grades: Record<string, { letter: string }>
  comments: string | undefined
  scannedPdfBase64: string | undefined
}

export async function requestEmployerEvaluationLink(
  internshipId: string,
): Promise<EmployerEvaluationLinkResponse> {
  const { data } = await api.post<EmployerEvaluationLinkResponse>(
    `/academic/evaluations/${internshipId}/resend-employer-link`,
  )
  return data
}

export async function submitManualEmployerEvaluation(
  internshipId: string,
  payload: ManualEmployerEvaluationPayload,
): Promise<void> {
  await api.post(`/academic/evaluations/${internshipId}/manual-evaluation`, payload)
}
