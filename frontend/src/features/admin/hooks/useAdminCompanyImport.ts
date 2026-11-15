import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useToast } from '../../../components/ui'
import { normalizeApiError } from '../../../lib/api'
import { downloadBlob } from '../../../lib/download-blob'
import { downloadCompanyCsvTemplate, importCompanyCsv } from '../api/crud'
import type { AdminCrudDomain } from '../crud-config'

interface UseAdminCompanyImportOptions {
  domain: AdminCrudDomain
  closeModal: () => void
}

export function useAdminCompanyImport({ domain, closeModal }: UseAdminCompanyImportOptions) {
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')
  const client = useQueryClient()
  const { addToast } = useToast()

  const importCompanies = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('CSV dosyası seçin')
      const data = new FormData()
      data.append('file', file)
      return importCompanyCsv(data)
    },
    onSuccess: async () => {
      closeModal()
      setFile(null)
      addToast({ variant: 'success', title: 'Başarılı', message: 'CSV içe aktarma tamamlandı.' })
      await client.invalidateQueries({ queryKey: [domain] })
    },
    onError: (err) => {
      const message = normalizeApiError(err).message
      setError(message)
      addToast({ variant: 'error', title: 'Hata', message })
    },
  })

  const chooseCsv = (files: File[]) => {
    const nextFile = files[0]
    if (!nextFile) return
    if (!nextFile.name.toLowerCase().endsWith('.csv')) {
      setFile(null)
      setError('Sadece CSV dosyaları kabul edilir.')
      return
    }
    if (nextFile.size > 5 * 1024 * 1024) {
      setFile(null)
      setError('CSV dosyası 5 MB sınırını aşamaz.')
      return
    }
    setFile(nextFile)
    setError('')
  }

  const downloadTemplate = async () => {
    const blob = await downloadCompanyCsvTemplate()
    downloadBlob(blob, 'firma_sablonu.csv')
  }

  return { file, error, chooseCsv, importCompanies, downloadTemplate }
}
