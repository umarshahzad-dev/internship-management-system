import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Plus,
  Pencil,
  Trash2,
} from 'lucide-react'
import { api } from '../../../lib/api'
import { DocumentTitle } from '../../../routes/pages'
import {
  PageHeader,
  Panel,
  Table,
  Button,
  Badge,
  Modal,
  Input,
  Textarea,
  Select,
  EmptyState,
  ErrorState,
  LoadingState,
  ConfirmDialog,
} from '../../../components/ui'
import { useToast } from '../../../components/ui/useToast'

interface DocumentTypeItem {
  id: string
  departmentId: string
  name: string
  description: string | null
  isRequired: boolean
  source: 'EXTERNAL_UPLOAD' | 'SYSTEM_GENERATED'
  allowedFileTypes: string[]
  maxFileSize: number
  displayOrder: number
  createdAt: string
}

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
    queryFn: async () => {
      const res = await api.get<DocumentTypeItem[]>('/academic/document-types')
      return res.data
    },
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
        await api.patch(`/academic/document-types/${editingItem.id}`, payload)
      } else {
        await api.post('/academic/document-types', payload)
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
    mutationFn: async (id: string) => {
      await api.delete(`/academic/document-types/${id}`)
    },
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

  const columns = [
    {
      key: 'order',
      header: 'SIRA',
      render: (row: DocumentTypeItem) => (
        <span className="font-mono text-xs text-gray-500 font-bold">{row.displayOrder}</span>
      ),
    },
    {
      key: 'name',
      header: 'BELGE ADI',
      render: (row: DocumentTypeItem) => (
        <div>
          <span className="font-semibold text-gray-900">{row.name}</span>
          {row.description && (
            <p className="text-xs text-gray-500 line-clamp-1">{row.description}</p>
          )}
        </div>
      ),
    },
    {
      key: 'source',
      header: 'KAYNAK',
      render: (row: DocumentTypeItem) => (
        <Badge variant={row.source === 'SYSTEM_GENERATED' ? 'info' : 'neutral'}>
          {row.source === 'SYSTEM_GENERATED' ? 'Sistem Tarafından Üretilir' : 'Öğrenci Yükler'}
        </Badge>
      ),
    },
    {
      key: 'formats',
      header: 'İZİN VERİLEN FORMATLAR',
      render: (row: DocumentTypeItem) => (
        <span className="text-xs font-mono uppercase bg-gray-100 px-2 py-0.5 rounded text-gray-700">
          {row.allowedFileTypes?.join(', ') || 'PDF'}
        </span>
      ),
    },
    {
      key: 'size',
      header: 'MAKS BOYUT',
      render: (row: DocumentTypeItem) => (
        <span className="text-xs text-gray-600 tabular-nums">{row.maxFileSize} MB</span>
      ),
    },
    {
      key: 'required',
      header: 'ZORUNLULUK',
      render: (row: DocumentTypeItem) => (
        row.isRequired ? (
          <Badge variant="danger">Zorunlu Belge</Badge>
        ) : (
          <Badge variant="neutral">İsteğe Bağlı</Badge>
        )
      ),
    },
    {
      key: 'actions',
      header: 'İŞLEMLER',
      render: (row: DocumentTypeItem) => (
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            onClick={() => handleOpenEdit(row)}
            className="flex items-center gap-1"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Düzenle</span>
          </Button>
          <Button
            variant="danger"
            onClick={() => setDeleteConfirmId(row.id)}
            className="flex items-center gap-1"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Sil</span>
          </Button>
        </div>
      ),
    },
  ]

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
              <Table columns={columns} data={documentTypes ?? []} />
            </div>
          )}
        </Panel>
      </div>

      {/* CREATE / EDIT MODAL */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? 'Belge Türünü Düzenle' : 'Yeni Belge Türü Ekle'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Belge Türü Adı *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Örn: Müstehaklık Belgesi, İşyeri Kabul Yazısı"
            error={errors.name}
          />

          <Textarea
            label="Açıklama / Yönerge (İsteğe Bağlı)"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Öğrencinin bu belgeyi nereden ve nasıl temin edeceğine dair açıklama…"
          />

          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Belge Kaynağı"
              value={source}
              onChange={(e) => setSource(e.target.value as 'EXTERNAL_UPLOAD' | 'SYSTEM_GENERATED')}
              options={[
                { value: 'EXTERNAL_UPLOAD', label: 'Öğrenci Yükler (Dış Belge)' },
                { value: 'SYSTEM_GENERATED', label: 'Sistem Tarafından Üretilir' },
              ]}
            />

            <Input
              label="Maksimum Dosya Boyutu (MB) *"
              type="number"
              min={1}
              max={25}
              value={maxSizeMb}
              onChange={(e) => setMaxSizeMb(Number(e.target.value))}
              error={errors.maxSizeMb}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="İzin Verilen Formatlar (Virgülle ayırın)"
              value={allowedFormatsStr}
              onChange={(e) => setAllowedFormatsStr(e.target.value)}
              placeholder="pdf, jpg, png"
            />

            <Input
              label="Görüntüleme Sırası"
              type="number"
              min={0}
              value={displayOrder}
              onChange={(e) => setDisplayOrder(Number(e.target.value))}
            />
          </div>

          <div className="pt-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isRequired}
                onChange={(e) => setIsRequired(e.target.checked)}
                className="rounded border-gray-300 text-navy focus:ring-navy"
              />
              <span>Başvuru tesliminde yüklenmesi ZORUNLU belge</span>
            </label>
            <p className="text-[11px] text-gray-500 mt-1 pl-5">
              İşaretlendiğinde öğrenciler bu belgeyi yüklemeden başvurularını teslim edemezler.
            </p>
          </div>

          <div className="flex justify-end gap-2 border-t pt-3">
            <Button variant="outline" type="button" onClick={() => setModalOpen(false)}>
              Vazgeç
            </Button>
            <Button
              variant="primary"
              type="submit"
              disabled={saveMutation.isPending}
            >
              {editingItem ? 'Güncellemeleri Kaydet' : 'Belge Türünü Oluştur'}
            </Button>
          </div>
        </form>
      </Modal>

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
