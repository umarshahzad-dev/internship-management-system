import { api } from '../../../lib/api'
import type { ApplicationDocument, RequiredDocumentType } from '../../internships/priority3'

export async function fetchInternshipDocuments(
  internshipId: string,
): Promise<ApplicationDocument[]> {
  const { data } = await api.get<ApplicationDocument[]>(`/internships/${internshipId}/documents`)
  return data
}

export async function fetchRequiredDocumentTypes(): Promise<RequiredDocumentType[]> {
  const { data } = await api.get<RequiredDocumentType[]>('/document-types')
  return data
}

export function reviewApplicationDocument(
  documentId: string,
  decision: 'accept' | 'reject',
  rejectionReason?: string,
) {
  return api.post(
    `/application-documents/${documentId}/${decision}`,
    decision === 'reject' ? { reason: rejectionReason } : undefined,
  )
}

export async function uploadInternshipDocument(
  internshipId: string,
  formData: FormData,
): Promise<void> {
  await api.post(`/internships/${internshipId}/documents`, formData)
}
