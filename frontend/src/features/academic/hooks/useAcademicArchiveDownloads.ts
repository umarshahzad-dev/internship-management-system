import { useState } from 'react'
import { useToast } from '../../../components/ui'
import { downloadBlob } from '../../../lib/download-blob'
import {
  downloadArchiveDocument,
  exportAcademicArchiveExcel,
  exportAcademicArchiveZip,
} from '../api'
import { buildArchiveFilterParams } from '../model/archive-filters'
import type { ArchiveResultFilter } from '../model/archive-filters'

export function useAcademicArchiveDownloads(
  filters: { search: string; result: ArchiveResultFilter; termId: string },
) {
  const { addToast } = useToast()
  const [isExporting, setIsExporting] = useState(false)
  const params = () => buildArchiveFilterParams(filters)

  const downloadDocument = async (url: string, filename: string) => {
    try {
      const data = await downloadArchiveDocument(url)
      downloadBlob(data, filename)
    } catch {
      addToast({ variant: 'error', title: 'Belge indirilemedi.' })
    }
  }

  const exportExcel = async () => {
    try {
      setIsExporting(true)
      const data = await exportAcademicArchiveExcel(params())
      downloadBlob(data, `staj-arsivi-${new Date().toISOString().slice(0, 10)}.xlsx`)
      addToast({ variant: 'success', title: 'Özet rapor başarıyla indirildi.' })
    } catch {
      addToast({ variant: 'error', title: 'Excel raporu oluşturulamadı.' })
    } finally {
      setIsExporting(false)
    }
  }

  const exportBulkZip = async () => {
    try {
      setIsExporting(true)
      const data = await exportAcademicArchiveZip(params())
      downloadBlob(data, `toplu-staj-arsivi-${new Date().toISOString().slice(0, 10)}.zip`)
      addToast({ variant: 'success', title: 'Toplu arşiv dosyası başarıyla indirildi.' })
    } catch {
      addToast({ variant: 'error', title: 'Toplu arşiv dosyası oluşturulamadı.' })
    } finally {
      setIsExporting(false)
    }
  }

  return { isExporting, downloadDocument, exportExcel, exportBulkZip }
}
