import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Plus,
  Trash2,
  Download,
  FileText,
} from 'lucide-react'
import { api } from '../../../lib/api'
import { DocumentTitle } from '../../../routes/pages'
import {
  PageHeader,
  Panel,
  Button,
  Modal,
  Input,
  Textarea,
  EmptyState,
  ErrorState,
  LoadingState,
  ConfirmDialog,
} from '../../../components/ui'
import { useToast } from '../../../components/ui/useToast'

interface ResourceItem {
  id: string
  departmentId: string
  title: string
  description: string | null
  filePath: string
  mimeType: string
  sizeBytes: number
  uploadedBy: string
  createdAt: string
  updatedAt: string
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}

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
    queryFn: async () => {
      const res = await api.get<ResourceItem[]>('/academic/resources')
      return res.data
    },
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

      await api.post('/academic/resources', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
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
    mutationFn: async (id: string) => {
      await api.delete(`/academic/resources/${id}`)
    },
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
      const res = await api.get(`/academic/resources/${id}/download`, {
        responseType: 'blob',
      })
      const downloadName = fileName.toLowerCase().endsWith('.pdf') ? fileName : `${fileName}.pdf`
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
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
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {resources?.map((res) => (
                <div
                  key={res.id}
                  className="flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-navy hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-navy/5 text-navy">
                        <FileText className="h-5 w-5" />
                      </div>
                      <Button
                        variant="secondary"
                        onClick={() => setDeleteConfirmId(res.id)}
                        className="text-gray-400 hover:text-red p-1"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>

                    <h4 className="mt-3 font-bold text-sm text-navy line-clamp-1">
                      {res.title}
                    </h4>
                    {res.description && (
                      <p className="mt-1 text-xs text-gray-500 line-clamp-2">
                        {res.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                    <span className="font-mono tabular-nums">
                      {formatBytes(res.sizeBytes)}
                    </span>
                    <Button
                      variant="outline"
                      onClick={() => handleDownload(res.id, res.title)}
                      className="flex items-center gap-1 text-xs px-2.5 py-1"
                    >
                      <Download className="h-3 w-3" />
                      <span>İndir</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      {/* UPLOAD MODAL */}
      <Modal
        open={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        title="Yardımcı Doküman Yükle"
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <Input
            label="Doküman Başlığı *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Örn: 2026 Yaz Stajı Kılavuzu ve Yönerge"
          />

          <Textarea
            label="Açıklama (İsteğe Bağlı)"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Öğrenciler için dokümanın içeriğine dair kısa bilgi…"
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Dosya Seçiniz *
            </label>
            <input
              type="file"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-navy file:text-white hover:file:bg-navy/90"
            />
            {selectedFile && (
              <p className="mt-1 text-xs text-emerald-600">
                Seçilen: {selectedFile.name} ({formatBytes(selectedFile.size)})
              </p>
            )}
          </div>

          {uploadError && (
            <p className="text-xs text-red">{uploadError}</p>
          )}

          <div className="flex justify-end gap-2 border-t pt-3">
            <Button
              variant="outline"
              type="button"
              onClick={() => setUploadModalOpen(false)}
            >
              Vazgeç
            </Button>
            <Button
              variant="primary"
              type="submit"
              disabled={uploadMutation.isPending}
            >
              Yüklemeyi Başlat
            </Button>
          </div>
        </form>
      </Modal>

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
