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
  const response = await fetch(
    `/api/v1/academic/evaluations/${internshipId}/resend-employer-link`,
    { method: 'POST' },
  )
  if (!response.ok) throw new Error('Bağlantı oluşturulamadı')
  return response.json()
}

export async function submitManualEmployerEvaluation(
  internshipId: string,
  payload: ManualEmployerEvaluationPayload,
): Promise<void> {
  const response = await fetch(`/api/v1/academic/evaluations/${internshipId}/manual-evaluation`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!response.ok) throw new Error('Değerlendirme kaydedilemedi')
}
