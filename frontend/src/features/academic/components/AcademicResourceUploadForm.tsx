import type { FormEvent } from 'react'
import { Button, Input, Modal, Textarea } from '../../../components/ui'
import { formatBytes } from '../model/resource-formatters'

interface AcademicResourceUploadFormProps {
  open: boolean
  title: string
  description: string
  selectedFile: File | null
  uploadError: string | null
  isUploading: boolean
  onTitleChange: (value: string) => void
  onDescriptionChange: (value: string) => void
  onFileChange: (file: File | null) => void
  onClose: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

export function AcademicResourceUploadForm({
  open,
  title,
  description,
  selectedFile,
  uploadError,
  isUploading,
  onTitleChange,
  onDescriptionChange,
  onFileChange,
  onClose,
  onSubmit,
}: AcademicResourceUploadFormProps) {
  return (
    <Modal open={open} onClose={onClose} title="Yardımcı Doküman Yükle">
      <form onSubmit={onSubmit} className="space-y-4">
        <Input
          label="Doküman Başlığı *"
          value={title}
          onChange={(event) => onTitleChange(event.target.value)}
          placeholder="Örn: 2026 Yaz Stajı Kılavuzu ve Yönerge"
        />

        <Textarea
          label="Açıklama (İsteğe Bağlı)"
          rows={3}
          value={description}
          onChange={(event) => onDescriptionChange(event.target.value)}
          placeholder="Öğrenciler için dokümanın içeriğine dair kısa bilgi…"
        />

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Dosya Seçiniz *
          </label>
          <input
            type="file"
            onChange={(event) => onFileChange(event.target.files?.[0] || null)}
            className="block w-full text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-navy file:text-white hover:file:bg-navy/90"
          />
          {selectedFile && (
            <p className="mt-1 text-xs text-emerald-600">
              Seçilen: {selectedFile.name} ({formatBytes(selectedFile.size)})
            </p>
          )}
        </div>

        {uploadError && <p className="text-xs text-red">{uploadError}</p>}

        <div className="flex justify-end gap-2 border-t pt-3">
          <Button variant="outline" type="button" onClick={onClose}>
            Vazgeç
          </Button>
          <Button
            variant="primary"
            type="submit"
            disabled={isUploading}
          >
            Yüklemeyi Başlat
          </Button>
        </div>
      </form>
    </Modal>
  )
}
