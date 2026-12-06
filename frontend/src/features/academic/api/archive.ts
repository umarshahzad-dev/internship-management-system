import { api } from '../../../lib/api'

export interface AcademicArchiveItem {
  id: string
  studentNumber: string | null
  studentName: string
  companyName: string
  startDate: string
  endDate: string
  status: string
  result: 'PASS' | 'FAIL'
  finalizedAt: string | null
  academicNote: string | null
}

export interface ArchiveResponse {
  items: AcademicArchiveItem[]
  total: number
  page: number
  limit: number
}

export interface ArchiveListParams {
  search: string | undefined
  result: 'PASS' | 'FAIL' | undefined
  termId: string | undefined
  page: number
  limit: number
}

export async function fetchAcademicArchive(params: ArchiveListParams): Promise<ArchiveResponse> {
  const { data } = await api.get<ArchiveResponse>('/academic/archive', { params })
  return data
}

export async function downloadArchiveDocument(url: string): Promise<Blob> {
  const { data } = await api.get<Blob>(url, { responseType: 'blob' })
  return data
}

export async function exportAcademicArchiveExcel(
  params: Omit<ArchiveListParams, 'page' | 'limit'>,
): Promise<Blob> {
  const { data } = await api.get<Blob>('/academic/archive/export-excel', {
    params,
    responseType: 'blob',
  })
  return data
}

export async function exportAcademicArchiveZip(
  params: Omit<ArchiveListParams, 'page' | 'limit'>,
): Promise<Blob> {
  const { data } = await api.get<Blob>('/academic/archive/export-bulk-zip', {
    params,
    responseType: 'blob',
  })
  return data
}
