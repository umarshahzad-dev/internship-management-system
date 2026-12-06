import { useState } from 'react'
import { fetchSgkDocument, updateSgkStatus, uploadSgkDocument } from '../api/sgk'

type RefetchSgkRows = () => Promise<unknown>

export function useSgkActions(refetchRows: RefetchSgkRows) {
  const [rowStatuses, setRowStatuses] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function updateStatus(id: string, nextStatus: string) {
    try {
      await updateSgkStatus(id, nextStatus)
      setRowStatuses((current) => ({ ...current, [id]: nextStatus }))
      setMessage('SGK durumu güncellendi.')
      setError('')
      await refetchRows()
    } catch (cause) {
      setError((cause as { message?: string }).message ?? 'SGK durumu güncellenemedi.')
    }
  }

  async function uploadDocument(id: string, file: File) {
    try {
      const data = new FormData()
      data.append('file', file)
      await uploadSgkDocument(id, data)
      setMessage('SGK belgesi yüklendi.')
      setError('')
      await refetchRows()
    } catch (cause) {
      setError((cause as { message?: string }).message ?? 'SGK belgesi yüklenemedi.')
    }
  }

  async function downloadDocument(id: string) {
    try {
      const blob = await fetchSgkDocument(id)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'sgk-ise-giris-bildirgesi.pdf'
      link.click()
      URL.revokeObjectURL(url)
    } catch (cause) {
      setError((cause as { message?: string }).message ?? 'SGK belgesi indirilemedi.')
    }
  }

  return { rowStatuses, message, error, updateStatus, uploadDocument, downloadDocument }
}
