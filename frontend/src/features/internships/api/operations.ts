import { api } from '../../../lib/api'

export interface InternshipDraftUpdate {
  companyId: string
  startDate: string
  endDate: string
}

export interface InternshipChecklistDocument {
  documentTypeId?: string
  status?: string
}

export interface InternshipChecklistDocumentType {
  id: string
  isRequired?: boolean
  source?: string
}

export type InternshipListAction = 'submit' | 'withdraw' | 'complete'

export async function fetchInternshipChecklistDocuments(
  internshipId: string,
): Promise<InternshipChecklistDocument[]> {
  const { data } = await api.get<InternshipChecklistDocument[]>(
    `/internships/${internshipId}/documents`,
  )
  return data
}

export async function fetchInternshipChecklistDocumentTypes(): Promise<InternshipChecklistDocumentType[]> {
  const { data } = await api.get<InternshipChecklistDocumentType[]>('/document-types')
  return data
}

export function performInternshipListAction(internshipId: string, action: InternshipListAction) {
  return api.post(`/internships/${internshipId}/${action}`)
}

export function updateInternshipDraft(internshipId: string, value: InternshipDraftUpdate) {
  return api.patch(`/internships/${internshipId}`, value)
}

export function createInternshipDraft(value: InternshipDraftUpdate) {
  return api.post('/internships', value)
}
