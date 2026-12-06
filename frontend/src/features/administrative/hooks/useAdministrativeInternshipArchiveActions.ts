import { useState } from 'react'
import { downloadBlob } from '../../../lib/download-blob'
import { fetchSgkDocument } from '../../sgk'
import type { InternshipArchiveItem } from '../components/AdministrativeInternshipsTable'

export function useAdministrativeInternshipArchiveActions() {
  const [detailRow, setDetailRow] = useState<InternshipArchiveItem | null>(null)

  const openDetails = (row: InternshipArchiveItem) => setDetailRow(row)
  const closeDetails = () => setDetailRow(null)

  const downloadDocument = async (id: string, name?: string) => {
    try {
      const blob = await fetchSgkDocument(id)
      const safe = (name || 'ogrenci').replace(/\s+/g, '_')
      downloadBlob(blob, `SGK_Ise_Giris_${safe}.pdf`)
    } catch {
      // The existing archive keeps download errors silent.
    }
  }

  return { detailRow, openDetails, closeDetails, downloadDocument }
}
