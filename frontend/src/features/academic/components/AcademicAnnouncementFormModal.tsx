import { Button, Input, Modal, Select, Textarea } from '../../../components/ui'

interface AcademicAnnouncementFormModalProps {
  open: boolean
  isEditing: boolean
  title: string
  content: string
  active: string
  errors: { title?: string; content?: string }
  isSaving: boolean
  valid: boolean
  onTitleChange: (title: string) => void
  onContentChange: (content: string) => void
  onActiveChange: (active: string) => void
  onClose: () => void
  onSave: () => void
}

export function AcademicAnnouncementFormModal({
  open,
  isEditing,
  title,
  content,
  active,
  errors,
  isSaving,
  valid,
  onTitleChange,
  onContentChange,
  onActiveChange,
  onClose,
  onSave,
}: AcademicAnnouncementFormModalProps) {
  return (
    <Modal
      open={open}
      title={isEditing ? 'Duyuruyu Düzenle' : 'Yeni Duyuru Yayınla'}
      onClose={onClose}
    >
      <div className="space-y-4">
        <Input
          label="Duyuru Başlığı *"
          value={title}
          error={errors.title}
          onChange={(event) => onTitleChange(event.target.value)}
          placeholder="Örn: 2026 Yaz Stajı Başvuru Evrakları Son Teslim Tarihi"
        />

        <Textarea
          label="Duyuru Metni *"
          rows={4}
          value={content}
          error={errors.content}
          onChange={(event) => onContentChange(event.target.value)}
          placeholder="Duyurunun detaylarını buraya giriniz…"
        />

        <Select
          label="Yayın Durumu"
          value={active}
          onChange={(event) => onActiveChange(event.target.value)}
          options={[
            { value: 'true', label: 'Hemen Yayına Al (Aktif)' },
            { value: 'false', label: 'Taslak Olarak Kaydet' },
          ]}
        />

        <div className="flex justify-end gap-2 border-t pt-3">
          <Button variant="outline" onClick={onClose}>
            Vazgeç
          </Button>
          <Button
            variant="primary"
            loading={isSaving}
            disabled={!valid || isSaving}
            onClick={onSave}
          >
            Kaydet ve Yayınla
          </Button>
        </div>
      </div>
    </Modal>
  )
}
