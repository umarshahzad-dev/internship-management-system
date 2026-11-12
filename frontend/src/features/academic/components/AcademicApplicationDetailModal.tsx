import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react'
import { Button, LoadingState, Modal } from '../../../components/ui'
import type { ApplicationDetail } from '../api'
import { AcademicApplicationDetailOverview } from './AcademicApplicationDetailOverview'
import { AcademicApplicationStatusBadge } from './AcademicApplicationStatusBadge'

type AcademicApplicationDetailModalProps = {
  open: boolean
  isLoading: boolean
  application: ApplicationDetail | null | undefined
  isApproving: boolean
  onClose: () => void
  onPreviewDocument: (url: string, filename: string) => void
  onDownloadDocument: (url: string, filename: string) => void
  onRequestRevision: (applicationId: string) => void
  onReject: (applicationId: string) => void
  onApprove: (applicationId: string) => void
}

export function AcademicApplicationDetailModal({
  open,
  isLoading,
  application,
  isApproving,
  onClose,
  onPreviewDocument,
  onDownloadDocument,
  onRequestRevision,
  onReject,
  onApprove,
}: AcademicApplicationDetailModalProps) {
  return (
    <Modal open={open} onClose={onClose} title="Staj Başvuru İncelemesi">
      {isLoading ? (
        <LoadingState label="Başvuru detayları yükleniyor…" />
      ) : application ? (
        <div className="space-y-6">
          <AcademicApplicationDetailOverview
            application={application}
            statusBadge={<AcademicApplicationStatusBadge status={application.status} />}
            onPreviewDocument={onPreviewDocument}
            onDownloadDocument={onDownloadDocument}
          />

          {application.status === 'PENDING_COMMISSION' && (
            <div className="flex flex-wrap items-center justify-end gap-3 border-t pt-4">
              <Button
                variant="outline"
                onClick={() => onRequestRevision(application.id)}
                className="flex items-center gap-1.5 text-navy border-gray-300 hover:bg-gray-50"
              >
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <span>Düzeltme İste</span>
              </Button>

              <Button
                variant="danger"
                onClick={() => onReject(application.id)}
                className="flex items-center gap-1.5"
              >
                <XCircle className="h-4 w-4" />
                <span>Reddet</span>
              </Button>

              <Button
                variant="primary"
                onClick={() => onApprove(application.id)}
                disabled={isApproving}
                className="flex items-center gap-1.5"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Onayla</span>
              </Button>
            </div>
          )}
        </div>
      ) : null}
    </Modal>
  )
}
