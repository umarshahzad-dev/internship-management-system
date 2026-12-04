import { useState } from 'react'
import { DocumentTitle } from '../../../components/ui'
import {
  DocumentPreviewModal,
} from '../../../components/ui'
import { useToast } from '../../../components/ui/useToast'
import { EvaluationFinalizationModal } from '../components/EvaluationFinalizationModal'
import { EvaluationRevisionModal } from '../components/EvaluationRevisionModal'
import { ManualEvaluationModal } from '../components/ManualEvaluationModal'
import { AcademicEvaluationDetailView } from '../components/AcademicEvaluationDetailView'
import { AcademicEvaluationsListView } from '../components/AcademicEvaluationsListView'
import {
  useAcademicEvaluationActions,
  useAcademicEvaluationDocumentDownload,
  useAcademicEvaluationDetail,
  useAcademicEvaluations,
} from '../hooks'

export function AcademicEvaluationsPage() {
  const [activeTab] = useState('ALL')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 15

  const { addToast } = useToast()
  const downloadDocument = useAcademicEvaluationDocumentDownload()

  // Active view: list vs master-detail
  const [selectedInternshipId, setSelectedInternshipId] = useState<string | null>(null)
  const [previewDocument, setPreviewDocument] = useState<{ url: string; filename: string } | null>(null)
  const [expandedLogs, setExpandedLogs] = useState<Record<number, boolean>>({ 0: true })

  const toggleLog = (index: number) => {
    setExpandedLogs((prev) => ({
      ...prev,
      [index]: !prev[index],
    }))
  }

  const { data, isLoading, isError, refetch } = useAcademicEvaluations(
    activeTab,
    search,
    page,
    pageSize,
  )
  const detailQuery = useAcademicEvaluationDetail(selectedInternshipId)
  const evaluationActions = useAcademicEvaluationActions(
    selectedInternshipId,
    () => setSelectedInternshipId(null),
  )

  const {
    confirmModal,
    setConfirmModal,
    confirmNote,
    setConfirmNote,
    revisionModal,
    setRevisionModal,
    revisionReason,
    setRevisionReason,
    manualEvalModal,
    setManualEvalModal,
    manualEmployerName,
    setManualEmployerName,
    manualOverrideReason,
    setManualOverrideReason,
    manualGrades,
    setManualGrades,
    manualFileName,
    handleFileUpload,
    finalizeMutation,
    revisionMutation,
    resendLinkMutation,
    manualEvalMutation,
  } = evaluationActions

  const totalPages = data ? Math.max(1, Math.ceil(data.total / pageSize)) : 1

  // =========================================================================
  // VIEW: MASTER-DETAIL LOGBOOK GRADING SCREEN
  // =========================================================================
  if (selectedInternshipId) {
    const detail = detailQuery.data

    return (
      <>
        <DocumentTitle title={`Staj Defteri Değerlendirme · ${detail?.student.name || ''}`} />
        <AcademicEvaluationDetailView
          internshipId={selectedInternshipId}
          detail={detail}
          isLoading={detailQuery.isLoading}
          expandedLogs={expandedLogs}
          isResendingEmployerLink={resendLinkMutation.isPending}
          onBack={() => setSelectedInternshipId(null)}
          onDownloadDocument={(url, filename) => void downloadDocument(url, filename)}
          onPreviewDocument={setPreviewDocument}
          onToggleLog={toggleLog}
          onResendEmployerLink={() => resendLinkMutation.mutate()}
          onUploadManualEvaluation={() => setManualEvalModal(true)}
          onRequestRevision={() => setRevisionModal(true)}
          onFinalize={(result) => setConfirmModal({ open: true, type: result })}
        />

        {/* FINALIZE CONFIRMATION MODAL */}
        <EvaluationFinalizationModal
          open={confirmModal.open}
          result={confirmModal.type}
          note={confirmNote}
          isPending={finalizeMutation.isPending}
          onClose={() => setConfirmModal({ open: false, type: 'PASS' })}
          onNoteChange={setConfirmNote}
          onConfirm={() => finalizeMutation.mutate({ result: confirmModal.type, note: confirmNote.trim() || undefined })}
        />

        {/* LOGBOOK REVISION MODAL */}
        <EvaluationRevisionModal
          open={revisionModal}
          reason={revisionReason}
          isPending={revisionMutation.isPending}
          onReasonChange={setRevisionReason}
          onClose={() => setRevisionModal(false)}
          onSubmit={() => {
            if (revisionReason.trim().length < 10) {
              addToast({ title: 'Uyarı', message: 'Gerekçe en az 10 karakter olmalıdır.', variant: 'error' })
              return
            }
            revisionMutation.mutate(revisionReason.trim())
          }}
        />

        {/* MANUAL EVALUATION / SCANNED SICIL FISI MODAL */}
        <ManualEvaluationModal
          open={manualEvalModal}
          employerName={manualEmployerName}
          hasExistingEvaluation={Boolean(detail?.evaluation)}
          overrideReason={manualOverrideReason}
          grades={manualGrades}
          fileName={manualFileName}
          isPending={manualEvalMutation.isPending}
          onEmployerNameChange={setManualEmployerName}
          onOverrideReasonChange={setManualOverrideReason}
          onGradeChange={(key, grade) => setManualGrades({ ...manualGrades, [key]: grade })}
          onFileUpload={handleFileUpload}
          onClose={() => setManualEvalModal(false)}
          onSubmit={() => {
            if (!manualEmployerName.trim()) {
              addToast({ title: 'Eksik Alan', message: 'Lütfen yetkili adını giriniz.', variant: 'error' })
              return
            }
            if (detail?.evaluation && manualOverrideReason.trim().length < 10) {
              addToast({
                title: 'Eksik Gerekçe',
                message: 'Mevcut değerlendirmeyi güncellemek için en az 10 karakter gerekçe giriniz.',
                variant: 'error',
              })
              return
            }
            manualEvalMutation.mutate()
          }}
        />
        <DocumentPreviewModal
          open={Boolean(previewDocument)}
          onClose={() => setPreviewDocument(null)}
          documentUrl={previewDocument?.url || ''}
          filename={previewDocument?.filename || 'belge'}
          mimeType="application/pdf"
        />
      </>
    )
  }

  // =========================================================================
  // VIEW: LIST OF INTERNSHIPS AWAITING EVALUATION
  // =========================================================================
  return (
    <>
      <DocumentTitle title="Staj Defteri Değerlendirmeleri" />
      <AcademicEvaluationsListView
        data={data}
        isLoading={isLoading}
        isError={isError}
        search={search}
        page={page}
        totalPages={totalPages}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        onRetry={() => void refetch()}
        onPageChange={setPage}
        onSelect={(internshipId) => {
          setSelectedInternshipId(internshipId)
          setExpandedLogs({ 0: true })
        }}
      />
    </>
  )
}
