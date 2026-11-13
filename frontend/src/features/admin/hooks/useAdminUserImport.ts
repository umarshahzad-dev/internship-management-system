import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type Dispatch, type SetStateAction } from 'react'
import { useToast } from '../../../components/ui'
import { normalizeApiError } from '../../../lib/api'
import { downloadBlob } from '../../../lib/download-blob'
import { fetchAdminUserCsvTemplate, importAdminUsers } from '../api/operations'

interface UseAdminUserImportOptions {
  setError: Dispatch<SetStateAction<string>>
  closeModal: () => void
}

export function useAdminUserImport({ setError, closeModal }: UseAdminUserImportOptions) {
  const [file, setFile] = useState<File | null>(null)
  const client = useQueryClient()
  const { addToast } = useToast()

  const importUsers = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('CSV dosyası seçin')
      const data = new FormData()
      data.append('file', file)
      return importAdminUsers(data)
    },
    onSuccess: async () => {
      closeModal()
      setFile(null)
      addToast({ variant: 'success', title: 'CSV içe aktarma tamamlandı' })
      await client.invalidateQueries({ queryKey: ['users'] })
    },
    onError: (err) => {
      const msg = normalizeApiError(err).message
      setError(msg)
      addToast({ variant: 'error', title: 'İçe aktarma hatası', message: msg })
    },
  })

  const downloadTemplate = async () => {
    const blob = await fetchAdminUserCsvTemplate()
    downloadBlob(blob, 'kullanici_sablonu.csv')
  }

  const selectCsv = (files: File[]) => {
    const next = files[0]
    if (!next) return
    if (!next.name.toLocaleLowerCase('tr-TR').endsWith('.csv') || next.size > 5 * 1024 * 1024) {
      setFile(null)
      setError(next.size > 5 * 1024 * 1024 ? 'CSV dosyası 5 MB sınırını aşamaz.' : 'Sadece CSV dosyaları kabul edilir.')
      return
    }
    setError('')
    setFile(next)
  }

  return { file, importUsers, downloadTemplate, selectCsv }
}
