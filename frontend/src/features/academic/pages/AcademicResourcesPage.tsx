import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { DocumentTitle } from '../../../routes/pages'
import { AcademicResourceUploadForm } from '../components/AcademicResourceUploadForm'
import { AcademicResourceList } from '../components/AcademicResourceList'
import {
  deleteResource,
  downloadResource,
  fetchResources,
  uploadResource,
} from '../api'
import type { ResourceItem } from '../api'
import {
  PageHeader,
  Panel,
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  ConfirmDialog,
} from '../../../components/ui'
import { useToast } from '../../../components/ui/useToast'

export function AcademicResourcesPage() {
  const queryClient = useQueryClient()
  const { addToast } = useToast()

  const [uploadModalOpen, setUploadModalOpen] = useState(false)
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)

  // Form states
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)

  // Query resources
  const { data: resources, isLoading, isError, refetch } = useQuery<ResourceItem[]>({
    queryKey: ['academic', 'resources'],
    queryFn: fetchResources,
  })

  // Upload mutation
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

  // Delete mutation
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

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault()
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

  const handleDownload = async (id: string, fileName: string) => {
    try {
      const data = await downloadResource(id)
      const downloadName = fileName.toLowerCase().endsWith('.pdf') ? fileName : `${fileName}.pdf`
      const url = window.URL.createObjectURL(new Blob([data], { type: 'application/pdf' }))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', downloadName)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch {
      addToast({ title: 'İndirme Başarısız', message: 'Dosya indirilirken bir hata oluştu.', variant: 'error' })
    }
  }

  return (
    <>
      <DocumentTitle title="Bölüm Yardımcı Dokümanları" />
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <PageHeader
            title="Yardımcı Dokümanlar ve Dosya Sürücüsü"
            description="Bölüm öğrencilerinin erişimine açık staj yönergeleri, defter yazım kılavuzları ve örnek belgeleri yönetin."
            backHref="/academic/dashboard"
            backLabel="Çalışma alanına dön"
          />
          <Button
            variant="primary"
            onClick={() => {
              setTitle('')
              setDescription('')
              setSelectedFile(null)
              setUploadError(null)
              setUploadModalOpen(true)
            }}
            className="flex items-center gap-1.5 shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Yeni Dosya Yükle</span>
          </Button>
        </div>

        <Panel>
          {isLoading ? (
            <LoadingState label="Dosyalar yükleniyor…" />
          ) : isError ? (
            <ErrorState
              title="Dosyalar alınamadı"
              message="Kaynak dosyalar yüklenirken bir hata meydana geldi."
              onRetry={() => void refetch()}
            />
          ) : resources?.length === 0 ? (
            <EmptyState
              title="Kayıtlı doküman yok"
              message="Bölüm sürücüsünde henüz yüklü bir staj kılavuzu veya dosya bulunmamaktadır."
            />
          ) : (
            <AcademicResourceList
              resources={resources ?? []}
              onDelete={setDeleteConfirmId}
              onDownload={(id, title) => void handleDownload(id, title)}
            />
          )}
        </Panel>
      </div>

      {/* UPLOAD MODAL */}
      <AcademicResourceUploadForm
        open={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        title={title}
        description={description}
        selectedFile={selectedFile}
        uploadError={uploadError}
        isUploading={uploadMutation.isPending}
        onTitleChange={setTitle}
        onDescriptionChange={setDescription}
        onFileChange={setSelectedFile}
        onSubmit={handleUploadSubmit}
      />

      {/* DELETE CONFIRM */}
      <ConfirmDialog
        open={Boolean(deleteConfirmId)}
        title="Dokümanı Sil"
        description="Bu dosyayı silmek istediğinize emin misiniz? Öğrenciler artık bu dosyayı indiremeyecektir."
        confirmLabel="Evet, Sil"
        cancelLabel="Vazgeç"
        variant="danger"
        onConfirm={() => deleteConfirmId && deleteMutation.mutate(deleteConfirmId)}
        onCancel={() => setDeleteConfirmId(null)}
      />
    </>
  )
}
