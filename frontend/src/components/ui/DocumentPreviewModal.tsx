import { useEffect, useRef, useState } from 'react'
import { Button } from './Button'
import { Modal } from './Modal'
import { Spinner } from './Spinner'
import { normalizeApiError } from '../../lib/api'
import { downloadBlob } from '../../lib/download-blob'
import { fetchDocumentPreviewBlob } from '../../features/shared/api/document-preview'

export interface DocumentPreviewModalProps {
  open: boolean
  onClose: () => void
  documentUrl: string
  filename: string
  mimeType?: string
}

export function DocumentPreviewModal({ open, onClose, documentUrl, filename, mimeType }: DocumentPreviewModalProps) {
  const [blob, setBlob] = useState<Blob | null>(null)
  const [objectUrl, setObjectUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const objectUrlRef = useRef<string | null>(null)

  useEffect(() => {
    if (!open) return undefined
    let active = true
    setBlob(null)
    setObjectUrl(null)
    setError(null)
    const cleanUrl = documentUrl.replace(/^\/api\/v1/, '')
    void fetchDocumentPreviewBlob(cleanUrl).then((previewBlob) => {
      if (!active) return
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
      const nextObjectUrl = URL.createObjectURL(previewBlob)
      objectUrlRef.current = nextObjectUrl
      setBlob(previewBlob)
      setObjectUrl(nextObjectUrl)
    }).catch((cause) => {
      if (active) setError(normalizeApiError(cause).message)
    })
    return () => {
      active = false
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current)
        objectUrlRef.current = null
      }
    }
  }, [open, documentUrl])

  const resolvedMime = mimeType || blob?.type || ''
  const isPdf = resolvedMime.startsWith('application/pdf') || filename.toLowerCase().endsWith('.pdf')
  const isImage = resolvedMime.startsWith('image/')

  return (
    <Modal open={open} onClose={onClose} title={filename} description="Belge önizleme">
      <div className="space-y-4">
        {error ? <p className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p> : null}
        {!error && !objectUrl ? <div className="flex justify-center py-12"><Spinner label="Belge yükleniyor" /></div> : null}
        {!error && objectUrl && isPdf ? <iframe title={filename} src={objectUrl} className="h-[65vh] w-full rounded border border-gray-200" /> : null}
        {!error && objectUrl && isImage ? <img src={objectUrl} alt={filename} className="max-h-[65vh] w-full object-contain rounded border border-gray-200" /> : null}
        {!error && objectUrl && !isPdf && !isImage ? <p className="rounded border border-gray-200 bg-gray-50 p-4 text-sm text-gray-600">Bu dosya türü önizlenemiyor.</p> : null}
        <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
          {blob ? <Button type="button" onClick={() => downloadBlob(blob, filename)}>İndir</Button> : null}
          <Button type="button" variant="secondary" onClick={onClose}>Kapat</Button>
        </div>
      </div>
    </Modal>
  )
}
