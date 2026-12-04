import type { EvaluationDetail } from '../api'
import { AcademicEvaluationActionBar } from './AcademicEvaluationActionBar'
import { AcademicEmployerEvaluationSummary } from './AcademicEmployerEvaluationSummary'
import { AcademicEvaluationDetailHeader } from './AcademicEvaluationDetailHeader'
import { DailyLogAccordion } from './DailyLogAccordion'
import { LoadingState } from '../../../components/ui'

type AcademicEvaluationDetailViewProps = {
  internshipId: string
  detail: EvaluationDetail | null | undefined
  isLoading: boolean
  expandedLogs: Record<number, boolean>
  isResendingEmployerLink: boolean
  onBack: () => void
  onDownloadDocument: (url: string, filename: string) => void
  onPreviewDocument: (document: { url: string; filename: string }) => void
  onToggleLog: (index: number) => void
  onResendEmployerLink: () => void
  onUploadManualEvaluation: () => void
  onRequestRevision: () => void
  onFinalize: (result: 'PASS' | 'FAIL') => void
}

export function AcademicEvaluationDetailView({
  internshipId,
  detail,
  isLoading,
  expandedLogs,
  isResendingEmployerLink,
  onBack,
  onDownloadDocument,
  onPreviewDocument,
  onToggleLog,
  onResendEmployerLink,
  onUploadManualEvaluation,
  onRequestRevision,
  onFinalize,
}: AcademicEvaluationDetailViewProps) {
  return (
    <div className="space-y-6">
      <AcademicEvaluationDetailHeader
        internshipId={internshipId}
        studentName={detail?.student.name}
        studentNumber={detail?.student.number}
        companyName={detail?.company.name}
        startDate={detail?.internship.startDate}
        endDate={detail?.internship.endDate}
        totalDays={detail?.internship.totalDays}
        isCompleted={detail?.internship.status === 'COMPLETED'}
        onBack={onBack}
        onDownload={onDownloadDocument}
        onPreview={onPreviewDocument}
      />

      {isLoading ? (
        <LoadingState label="Staj defteri ve kayıtlar yükleniyor…" />
      ) : detail ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-4">
            <DailyLogAccordion
              logs={detail.logs}
              expandedLogs={expandedLogs}
              onToggle={onToggleLog}
            />
          </div>

          <div className="lg:col-span-4 space-y-4">
            <AcademicEmployerEvaluationSummary
              evaluation={detail.evaluation}
              isResending={isResendingEmployerLink}
              onResend={onResendEmployerLink}
              onManualUpload={onUploadManualEvaluation}
            />
          </div>
        </div>
      ) : null}

      <AcademicEvaluationActionBar
        canFinalize={Boolean(detail?.evaluation && ['EVALUATION', 'GRADED'].includes(detail.internship.status))}
        canRequestRevision={Boolean(detail && ['PENDING_EVALUATION', 'EVALUATION'].includes(detail.internship.status))}
        onRequestRevision={onRequestRevision}
        onFinalize={onFinalize}
      />
    </div>
  )
}
