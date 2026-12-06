import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { downloadBlob } from '../../../lib/download-blob'
import { exportAdministrativeSgkQueue, fetchSgkDocument } from '../../sgk'
import type { SgkQueueItem } from '../components/AdministrativeSgkQueueTable'

export function useAdministrativeSgkQueueActions() {
  const queryClient = useQueryClient()
  const [downloading, setDownloading] = useState(false)
  const [selectedRow, setSelectedRow] = useState<SgkQueueItem | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  const downloadExcel = async () => {
    setDownloading(true)
    try {
      const blob = await exportAdministrativeSgkQueue()
      downloadBlob(blob, 'KTUN_SGK_Kuyrugu.xlsx')
    } catch {
      // Handled via standard API error normalization
    } finally {
      setDownloading(false)
    }
  }

  const downloadDocument = async (id: string, studentName?: string) => {
    try {
      const blob = await fetchSgkDocument(id)
      const safeName = (studentName || 'ogrenci').replace(/\s+/g, '_')
      downloadBlob(blob, `SGK_Ise_Giris_${safeName}.pdf`)
    } catch {
      // The existing queue keeps document download errors silent.
    }
  }

  const openCompletionModal = (row: SgkQueueItem) => {
    setSelectedRow(row)
    setModalOpen(true)
  }

  const closeCompletionModal = () => setModalOpen(false)

  const refreshQueue = async () => {
    await queryClient.invalidateQueries({ queryKey: ['sgk'] })
  }

  return {
    downloading,
    selectedRow,
    modalOpen,
    downloadExcel,
    downloadDocument,
    openCompletionModal,
    closeCompletionModal,
    refreshQueue,
  }
}
