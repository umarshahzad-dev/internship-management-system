import { api } from '../../../lib/api'

export async function fetchDocumentPreviewBlob(cleanUrl: string): Promise<Blob> {
  const { data } = await api.get<Blob>(cleanUrl, { responseType: 'blob' })
  return data
}
