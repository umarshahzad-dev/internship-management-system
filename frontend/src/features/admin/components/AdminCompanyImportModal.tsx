import { Button, FileUpload, Modal } from '../../../components/ui'

interface AdminCompanyImportModalProps {
  open: boolean
  file: File | null
  error: string
  isImporting: boolean
  onClose: () => void
  onFilesSelected: (files: File[]) => void
  onDownloadTemplate: () => void
  onImport: () => void
}

export function AdminCompanyImportModal({
  open,
  file,
  error,
  isImporting,
  onClose,
  onFilesSelected,
  onDownloadTemplate,
  onImport,
}: AdminCompanyImportModalProps) {
  return (
    <Modal open={open} title="Firma CSV İçe Aktar" onClose={onClose}>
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
        error={error}
      />
      {file ? <p className="mt-2 text-xs text-gray-600">{file.name}</p> : null}
      <Button
        className="mt-4"
        loading={isImporting}
        disabled={!file || isImporting}
        onClick={onImport}
      >
        İçe aktar
      </Button>
    </Modal>
  )
}
