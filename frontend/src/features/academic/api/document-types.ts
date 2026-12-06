import { api } from '../../../lib/api'

export interface DocumentTypeItem {
  id: string
  departmentId: string
  name: string
  description: string | null
  isRequired: boolean
  source: 'EXTERNAL_UPLOAD' | 'SYSTEM_GENERATED'
  allowedFileTypes: string[]
  maxFileSize: number
  displayOrder: number
  createdAt: string
}

export interface SaveDocumentTypeInput {
  name: string
  description: string | undefined
  source: 'EXTERNAL_UPLOAD' | 'SYSTEM_GENERATED'
  allowedFormats: string[]
  maxSizeMb: number
  isRequired: boolean
  displayOrder: number
}

export async function fetchDocumentTypes(): Promise<DocumentTypeItem[]> {
  const { data } = await api.get<DocumentTypeItem[]>('/academic/document-types')
  return data
}

export async function createDocumentType(
  input: SaveDocumentTypeInput,
): Promise<void> {
  await api.post('/academic/document-types', input)
}

export async function updateDocumentType(
  id: string,
  input: SaveDocumentTypeInput,
): Promise<void> {
  await api.patch(`/academic/document-types/${id}`, input)
}

export async function deleteDocumentType(id: string): Promise<void> {
  await api.delete(`/academic/document-types/${id}`)
}
