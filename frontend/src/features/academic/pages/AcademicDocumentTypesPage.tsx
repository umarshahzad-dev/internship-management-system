import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { AcademicDocumentTypeFormModal } from '../components/AcademicDocumentTypeFormModal'
import { AcademicDocumentTypesTable } from '../components/AcademicDocumentTypesTable'
import { DocumentTitle } from '../../../routes/pages'
import {
  createDocumentType,
  deleteDocumentType,
  fetchDocumentTypes,
  updateDocumentType,
} from '../api'
import type { DocumentTypeItem } from '../api'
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

export function AcademicDocumentTypesPage() {
  const queryClient = useQueryClient()
  const { addToast } = useToast()

  // Modal states
  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<DocumentTypeItem | null>(null)
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)

  // Form states
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [source, setSource] = useState<'EXTERNAL_UPLOAD' | 'SYSTEM_GENERATED'>('EXTERNAL_UPLOAD')
  const [allowedFormatsStr, setAllowedFormatsStr] = useState('pdf, jpg, png')
  const [maxSizeMb, setMaxSizeMb] = useState(5)
  const [isRequired, setIsRequired] = useState(false)
  const [displayOrder, setDisplayOrder] = useState(0)

  // Form errors
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Fetch list
  const { data: documentTypes, isLoading, isError, refetch } = useQuery<DocumentTypeItem[]>({
    queryKey: ['academic', 'document-types'],
    queryFn: fetchDocumentTypes,
  })

  // Open create modal
  const handleOpenCreate = () => {
    setEditingItem(null)
    setName('')
    setDescription('')
    setSource('EXTERNAL_UPLOAD')
    setAllowedFormatsStr('pdf, jpg, png')
    setMaxSizeMb(5)
    setIsRequired(false)
    setDisplayOrder(documentTypes ? documentTypes.length + 1 : 1)
    setErrors({})
    setModalOpen(true)
  }

  // Open edit modal
  const handleOpenEdit = (item: DocumentTypeItem) => {
    setEditingItem(item)
    setName(item.name)
    setDescription(item.description || '')
    setSource(item.source)
    setAllowedFormatsStr(item.allowedFileTypes.join(', '))
    setMaxSizeMb(item.maxFileSize)
    setIsRequired(item.isRequired)
    setDisplayOrder(item.displayOrder)
    setErrors({})
    setModalOpen(true)
  }

  // Save mutation (create or update)
  const saveMutation = useMutation({
    mutationFn: async () => {
      const allowedFormats = allowedFormatsStr
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)

      const payload = {
        name: name.trim(),
        description: description.trim() || undefined,
        source,
        allowedFormats,
        maxSizeMb: Number(maxSizeMb),
        isRequired,
        displayOrder: Number(displayOrder),
      }

      if (editingItem) {
        await updateDocumentType(editingItem.id, payload)
      } else {
        await createDocumentType(payload)
      }
    },
    onSuccess: () => {
      addToast({
        title: editingItem ? 'Belge Türü Güncellendi' : 'Belge Türü Oluşturuldu',
        message: 'Bölüm staj belge tanımları güncellendi.',
        variant: 'success',
      })
      queryClient.invalidateQueries({ queryKey: ['academic', 'document-types'] })
      setModalOpen(false)
    },
    onError: (err: any) => {
      addToast({ title: 'Kayıt Başarısız', message: err.message || 'Hata oluştu.', variant: 'error' })
    },
  })

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: deleteDocumentType,
    onSuccess: () => {
      addToast({ title: 'Silindi', message: 'Belge türü başarıyla silindi.', variant: 'success' })
      queryClient.invalidateQueries({ queryKey: ['academic', 'document-types'] })
      setDeleteConfirmId(null)
    },
    onError: (err: any) => {
      addToast({ title: 'Hata', message: err.message || 'Silme işlemi gerçekleştirilemedi.', variant: 'error' })
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const newErrors: Record<string, string> = {}
    if (name.trim().length < 2 || name.trim().length > 120) {
      newErrors.name = 'Belge adı 2 ile 120 karakter arasında olmalıdır.'
    }
    if (maxSizeMb < 1 || maxSizeMb > 25) {
      newErrors.maxSizeMb = 'Boyut sınırı 1 ile 25 MB arasında olmalıdır.'
    }
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }
    setErrors({})
    saveMutation.mutate()
  }

  return (
    <>
      <DocumentTitle title="Bölüm Belge Türleri" />
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <PageHeader
            title="Bölüm Staj Belge Türleri"
            description="Bölümünüz öğrencileri için başvuru aşamasında zorunlu veya isteğe bağlı tutulan resmi belge türlerini tanımlayın."
            backHref="/academic/dashboard"
            backLabel="Çalışma alanına dön"
          />
          <Button
            variant="primary"
            onClick={handleOpenCreate}
            className="flex items-center gap-1.5 shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Yeni Belge Türü Ekle</span>
          </Button>
        </div>

        <Panel>
          {isLoading ? (
            <LoadingState label="Belge türleri yükleniyor…" />
          ) : isError ? (
            <ErrorState
              title="Belge türleri alınamadı"
              message="Veriler yüklenirken bir hata meydana geldi."
              onRetry={() => void refetch()}
            />
          ) : documentTypes?.length === 0 ? (
            <EmptyState
              title="Tanımlı belge türü yok"
              message="Bölümünüze ait henüz bir staj belge türü tanımlanmamış."
            />
          ) : (
            <div className="mt-2 space-y-4">
              <AcademicDocumentTypesTable
                documentTypes={documentTypes ?? []}
                onEdit={handleOpenEdit}
                onDelete={setDeleteConfirmId}
              />
            </div>
          )}
        </Panel>
      </div>

      <AcademicDocumentTypeFormModal
        open={modalOpen}
        editingItem={editingItem}
        name={name}
        setName={setName}
        description={description}
        setDescription={setDescription}
        source={source}
        setSource={setSource}
        allowedFormatsStr={allowedFormatsStr}
        setAllowedFormatsStr={setAllowedFormatsStr}
        maxSizeMb={maxSizeMb}
        setMaxSizeMb={setMaxSizeMb}
        isRequired={isRequired}
        setIsRequired={setIsRequired}
        displayOrder={displayOrder}
        setDisplayOrder={setDisplayOrder}
        errors={errors}
        isSaving={saveMutation.isPending}
        onSubmit={handleSubmit}
        onClose={() => setModalOpen(false)}
      />

      {/* DELETE CONFIRM */}
      <ConfirmDialog
        open={Boolean(deleteConfirmId)}
        title="Belge Türünü Sil"
        description="Bu belge türünü silmek istediğinize emin misiniz? Bu işlem geri alınamaz."
        confirmLabel="Evet, Sil"
        cancelLabel="Vazgeç"
        variant="danger"
        onConfirm={() => deleteConfirmId && deleteMutation.mutate(deleteConfirmId)}
        onCancel={() => setDeleteConfirmId(null)}
      />
    </>
  )
}
