import { api, unwrapPaginated } from '../../../lib/api'

export interface PdfStudentOption {
  id: string
  firstName: string
  lastName: string
  role: string
}

export async function fetchPdfStudentOptions(): Promise<PdfStudentOption[]> {
  const { data } = await api.get<PdfStudentOption[] | { items: PdfStudentOption[] }>('/users')
  return unwrapPaginated(data)
}

export async function fetchGeneratedPdf(target: string): Promise<Blob> {
  const { data } = await api.get<Blob>(target, { responseType: 'blob' })
  return data
}
