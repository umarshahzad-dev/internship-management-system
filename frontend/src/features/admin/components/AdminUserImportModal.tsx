import { Button, FileUpload, Modal } from '../../../components/ui'

interface AdminUserImportModalProps {
  open: boolean
  file: File | null
  error: string
  isImporting: boolean
  onClose: () => void
  onDownloadTemplate: () => void
  onFilesSelected: (files: File[]) => void
  onImport: () => void
}

export function AdminUserImportModal({
  open,
  file,
  error,
  isImporting,
  onClose,
  onDownloadTemplate,
  onFilesSelected,
  onImport,
}: AdminUserImportModalProps) {
  return (
    <Modal
      open={open}
      title="CSV İçe Aktar"
      onClose={onClose}
      description="Ad, Soyad, E-posta, Rol, Bölüm, Öğrenci Numarası sütunlarını kullanın."
    >
      <button
        type="button"
        className="mb-3 text-sm font-semibold text-navy underline cursor-pointer"
        onClick={onDownloadTemplate}
      >
        Şablonu İndir
      </button>
      <FileUpload
        label="CSV dosyası"
        hint="CSV dosyası seçin (maks. 5 MB)"
        accept=".csv,text/csv"
        onFilesSelected={onFilesSelected}
      />
      {file ? <p className="mt-2 text-xs text-gray-600">{file.name}</p> : null}
      {error ? <p className="mt-2 text-sm text-red-700">{error}</p> : null}
      <Button
        className="mt-4"
        loading={isImporting}
        disabled={!file}
        onClick={onImport}
      >
        İçe aktar
      </Button>
    </Modal>
  )
}
