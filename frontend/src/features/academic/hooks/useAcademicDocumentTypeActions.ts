import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createDocumentType,
  deleteDocumentType,
  updateDocumentType,
  type DocumentTypeItem,
} from '../api'
import { useToast } from '../../../components/ui/useToast'

export function useAcademicDocumentTypeActions() {
  const queryClient = useQueryClient()
  const { addToast } = useToast()

  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<DocumentTypeItem | null>(null)
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [source, setSource] = useState<'EXTERNAL_UPLOAD' | 'SYSTEM_GENERATED'>('EXTERNAL_UPLOAD')
  const [allowedFormatsStr, setAllowedFormatsStr] = useState('pdf, jpg, png')
  const [maxSizeMb, setMaxSizeMb] = useState(5)
  const [isRequired, setIsRequired] = useState(false)
  const [displayOrder, setDisplayOrder] = useState(0)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const handleOpenCreate = (documentTypes?: DocumentTypeItem[]) => {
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

  const saveMutation = useMutation({
    mutationFn: async () => {
      const allowedFormats = allowedFormatsStr
        .split(',')
        .map((format) => format.trim().toLowerCase())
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

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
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

  return {
    modalOpen,
    setModalOpen,
    editingItem,
    deleteConfirmId,
    setDeleteConfirmId,
    name,
    setName,
    description,
    setDescription,
    source,
    setSource,
    allowedFormatsStr,
    setAllowedFormatsStr,
    maxSizeMb,
    setMaxSizeMb,
    isRequired,
    setIsRequired,
    displayOrder,
    setDisplayOrder,
    errors,
    saveMutation,
    deleteMutation,
    handleOpenCreate,
    handleOpenEdit,
    handleSubmit,
  }
}
