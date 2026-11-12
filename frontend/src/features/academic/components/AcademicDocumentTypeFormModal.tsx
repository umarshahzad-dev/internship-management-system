import type { FormEventHandler } from 'react'
import { Button, Input, Modal, Select, Textarea } from '../../../components/ui'
import type { DocumentTypeItem } from '../api'

interface AcademicDocumentTypeFormModalProps {
  open: boolean
  editingItem: DocumentTypeItem | null
  name: string
  setName: (value: string) => void
  description: string
  setDescription: (value: string) => void
  source: 'EXTERNAL_UPLOAD' | 'SYSTEM_GENERATED'
  setSource: (value: 'EXTERNAL_UPLOAD' | 'SYSTEM_GENERATED') => void
  allowedFormatsStr: string
  setAllowedFormatsStr: (value: string) => void
  maxSizeMb: number
  setMaxSizeMb: (value: number) => void
  isRequired: boolean
  setIsRequired: (value: boolean) => void
  displayOrder: number
  setDisplayOrder: (value: number) => void
  errors: Record<string, string>
  isSaving: boolean
  onSubmit: FormEventHandler<HTMLFormElement>
  onClose: () => void
}

export function AcademicDocumentTypeFormModal({
  open,
  editingItem,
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
  isSaving,
  onSubmit,
  onClose,
}: AcademicDocumentTypeFormModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingItem ? 'Belge Türünü Düzenle' : 'Yeni Belge Türü Ekle'}
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Input
          label="Belge Türü Adı *"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Örn: Müstehaklık Belgesi, İşyeri Kabul Yazısı"
          error={errors.name}
        />

        <Textarea
          label="Açıklama / Yönerge (İsteğe Bağlı)"
          rows={2}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Öğrencinin bu belgeyi nereden ve nasıl temin edeceğine dair açıklama…"
        />

        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Belge Kaynağı"
            value={source}
            onChange={(event) => setSource(event.target.value as 'EXTERNAL_UPLOAD' | 'SYSTEM_GENERATED')}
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
            onChange={(event) => setMaxSizeMb(Number(event.target.value))}
            error={errors.maxSizeMb}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="İzin Verilen Formatlar (Virgülle ayırın)"
            value={allowedFormatsStr}
            onChange={(event) => setAllowedFormatsStr(event.target.value)}
            placeholder="pdf, jpg, png"
          />

          <Input
            label="Görüntüleme Sırası"
            type="number"
            min={0}
            value={displayOrder}
            onChange={(event) => setDisplayOrder(Number(event.target.value))}
          />
        </div>

        <div className="pt-2">
          <label className="flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isRequired}
              onChange={(event) => setIsRequired(event.target.checked)}
              className="rounded border-gray-300 text-navy focus:ring-navy"
            />
            <span>Başvuru tesliminde yüklenmesi ZORUNLU belge</span>
          </label>
          <p className="text-[11px] text-gray-500 mt-1 pl-5">
            İşaretlendiğinde öğrenciler bu belgeyi yüklemeden başvurularını teslim edemezler.
          </p>
        </div>

        <div className="flex justify-end gap-2 border-t pt-3">
          <Button variant="outline" type="button" onClick={onClose}>
            Vazgeç
          </Button>
          <Button variant="primary" type="submit" disabled={isSaving}>
            {editingItem ? 'Güncellemeleri Kaydet' : 'Belge Türünü Oluştur'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
