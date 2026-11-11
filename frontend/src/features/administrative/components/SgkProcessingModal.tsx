import { useState } from 'react'
import { Button, FileUpload, Modal, useToast } from '../../../components/ui'
import { updateSgkStatus, uploadSgkDocument } from '../../domain/api/sgk'

export interface SgkItemContext {
  id: string
  internshipId: string
  studentId?: string | null
  studentName?: string
  studentNumber?: string | null
  tcKimlik?: string | null
  startDate?: string
  endDate?: string
  companyName?: string
  taxNumber?: string
  sgkNumber?: string | null
  status?: string
}

interface SgkProcessingModalProps {
  open: boolean
  row: SgkItemContext | null
  onClose: () => void
  onSuccess: () => Promise<void> | void
}

export function SgkProcessingModal({ open, row, onClose, onSuccess }: SgkProcessingModalProps) {
  const { addToast } = useToast()
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState('')

  const handleFiles = (files: File[]) => {
    const selected = files[0]
    if (!selected) return
    if (!selected.name.toLowerCase().endsWith('.pdf')) {
      setFile(null)
      setFileError('Yalnızca PDF formatındaki belgeler yüklenebilir.')
      return
    }
    if (selected.size > 10 * 1024 * 1024) {
      setFile(null)
      setFileError('Belge boyutu 10 MB sınırını aşamaz.')
      return
    }
    setFileError('')
    setFile(selected)
  }

  const handleComplete = async () => {
    if (!row) return
    setSubmitting(true)
    setServerError('')

    try {
      // 1. If file provided, upload it first
      if (file) {
        const formData = new FormData()
        formData.append('file', file)
        await uploadSgkDocument(row.id, formData)
      }

      // 2. Patch status to ACTIVE (atomically transitions internship to ONGOING)
      await updateSgkStatus(row.id, 'ACTIVE')

      addToast({ variant: 'success', title: 'SGK kaydı başarıyla tamamlandı' })
      setFile(null)
      setFileError('')
      setServerError('')
      await onSuccess()
      onClose()
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'İşlem tamamlanırken bir hata oluştu.'
      setServerError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      open={open}
      title="SGK Kaydını Tamamla"
      onClose={() => {
        if (!submitting) {
          setFile(null)
          setFileError('')
          setServerError('')
          onClose()
        }
      }}
      description="Öğrencinin sigorta giriş kaydını onaylayarak staj sürecini etkinleştirin."
    >
      <div className="space-y-4">
        {/* Read-only Context */}
        <div className="rounded border border-gray-200 bg-gray-50/80 p-3.5 text-xs text-gray-700">
          <h4 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-navy">Staj ve Kurum Bilgileri</h4>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <span className="font-semibold text-gray-500">Öğrenci Adı:</span>{' '}
              <span className="font-bold text-navy">{row?.studentName || '—'}</span>
            </div>
            <div>
              <span className="font-semibold text-gray-500">Öğrenci No:</span>{' '}
              <span className="tabular-nums text-navy">{row?.studentNumber || '—'}</span>
            </div>
            <div>
              <span className="font-semibold text-gray-500">T.C. Kimlik No:</span>{' '}
              <span className="tabular-nums text-navy">{row?.tcKimlik || '—'}</span>
            </div>
            <div>
              <span className="font-semibold text-gray-500">Staj Tarihleri:</span>{' '}
              <span className="font-medium text-navy">{row?.startDate ? `${row.startDate} — ${row.endDate}` : '—'}</span>
            </div>
            <div>
              <span className="font-semibold text-gray-500">Firma Adı:</span>{' '}
              <span className="font-medium text-navy">{row?.companyName || '—'}</span>
            </div>
            <div>
              <span className="font-semibold text-gray-500">Vergi No:</span>{' '}
              <span className="tabular-nums text-navy">{row?.taxNumber || '—'}</span>
            </div>
            <div>
              <span className="font-semibold text-gray-500">SGK Sicil No:</span>{' '}
              <span className="tabular-nums text-navy">{row?.sgkNumber || '—'}</span>
            </div>
          </div>
        </div>

        {/* Optional Document Upload */}
        <div>
          <FileUpload
            label="İşe Giriş Bildirgesi (İsteğe Bağlı)"
            hint="Onaylı SGK belgesi mevcutsa yükleyin (PDF, maks. 10 MB). Öğrencinin e-Devlet belgesi getirdiği durumlarda boş bırakılabilir."
            accept=".pdf,application/pdf"
            onFilesSelected={handleFiles}
            error={fileError}
          />
          {file ? (
            <p className="mt-1.5 text-xs font-semibold text-emerald-700">
              Seçilen Belge: {file.name} ({(file.size / 1024).toFixed(0)} KB)
            </p>
          ) : null}
        </div>

        {/* Inline Server Error */}
        {serverError ? (
          <div className="rounded border border-red-200 bg-red-50 p-2.5 text-xs font-medium text-red-800" role="alert">
            {serverError}
          </div>
        ) : null}

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="secondary"
            disabled={submitting}
            onClick={() => {
              setFile(null)
              setFileError('')
              setServerError('')
              onClose()
            }}
          >
            Vazgeç
          </Button>
          <Button
            type="button"
            variant="primary"
            loading={submitting}
            disabled={submitting}
            onClick={() => void handleComplete()}
          >
            İşlemi Tamamla
          </Button>
        </div>
      </div>
    </Modal>
  )
}
