import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { FormEvent } from 'react'
import { useState } from 'react'
import { useToast } from '../../../components/ui/useToast'
import { deleteResource, uploadResource } from '../api'

export function useAcademicResourceActions() {
  const queryClient = useQueryClient()
  const { addToast } = useToast()
  const [uploadModalOpen, setUploadModalOpen] = useState(false)
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!selectedFile) throw new Error('Dosya seçilmedi')
      const formData = new FormData()
      formData.append('title', title.trim())
      if (description.trim()) {
        formData.append('description', description.trim())
      }
      formData.append('file', selectedFile)

      await uploadResource(formData)
    },
    onSuccess: () => {
      addToast({ title: 'Dosya Yüklendi', message: 'Yardımcı kaynak başarıyla eklendi.', variant: 'success' })
      queryClient.invalidateQueries({ queryKey: ['academic', 'resources'] })
      setUploadModalOpen(false)
      setTitle('')
      setDescription('')
      setSelectedFile(null)
      setUploadError(null)
    },
    onError: (err: any) => {
      addToast({ title: 'Yükleme Başarısız', message: err.message || 'Dosya yüklenemedi.', variant: 'error' })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deleteResource,
    onSuccess: () => {
      addToast({ title: 'Silindi', message: 'Dosya başarıyla silindi.', variant: 'success' })
      queryClient.invalidateQueries({ queryKey: ['academic', 'resources'] })
      setDeleteConfirmId(null)
    },
    onError: (err: any) => {
      addToast({ title: 'Hata', message: err.message || 'Silme işlemi yapılamadı.', variant: 'error' })
    },
  })

  function openUploadModal() {
    setTitle('')
    setDescription('')
    setSelectedFile(null)
    setUploadError(null)
    setUploadModalOpen(true)
  }

  function handleUploadSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim()) {
      setUploadError('Lütfen bir doküman başlığı giriniz.')
      return
    }
    if (!selectedFile) {
      setUploadError('Lütfen yüklenecek dosyayı seçiniz.')
      return
    }
    setUploadError(null)
    uploadMutation.mutate()
  }

  return {
    uploadModalOpen,
    deleteConfirmId,
    setDeleteConfirmId,
    title,
    setTitle,
    description,
    setDescription,
    selectedFile,
    setSelectedFile,
    uploadError,
    uploadMutation,
    deleteMutation,
    openUploadModal,
    closeUploadModal: () => setUploadModalOpen(false),
    closeDeleteConfirm: () => setDeleteConfirmId(null),
    handleUploadSubmit,
  }
}
