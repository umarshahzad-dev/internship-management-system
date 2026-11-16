import { useState } from 'react'
import { DocumentTitle } from '../../../routes/pages'
import { downloadEvaluationDocument } from '../api'
import {
  PageHeader,
  Panel,
  DataToolbar,
  Pagination,
  EmptyState,
  ErrorState,
  LoadingState,
  DocumentPreviewModal,
} from '../../../components/ui'
import { useToast } from '../../../components/ui/useToast'
import { EvaluationFinalizationModal } from '../components/EvaluationFinalizationModal'
import { EvaluationRevisionModal } from '../components/EvaluationRevisionModal'
import { ManualEvaluationModal } from '../components/ManualEvaluationModal'
import { AcademicEvaluationQueueTable } from '../components/AcademicEvaluationQueueTable'
import { AcademicEvaluationDetailView } from '../components/AcademicEvaluationDetailView'
import {
  useAcademicEvaluationActions,
  useAcademicEvaluationDetail,
  useAcademicEvaluations,
} from '../hooks'

export function AcademicEvaluationsPage() {
  const [activeTab] = useState('ALL')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 15

  const { addToast } = useToast()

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

  // Document download handler
  const handleDownloadDoc = async (url: string, filename: string) => {
    try {
      const data = await downloadEvaluationDocument(url)
      const blobUrl = window.URL.createObjectURL(new Blob([data]))
      const link = document.createElement('a')
      link.href = blobUrl
      link.setAttribute('download', filename)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(blobUrl)
    } catch {
      addToast({ variant: 'error', title: 'Belge indirilemedi.' })
    }
  }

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
          onDownloadDocument={(url, filename) => void handleDownloadDoc(url, filename)}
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
          grades={manualGrades}
          fileName={manualFileName}
          isPending={manualEvalMutation.isPending}
          onEmployerNameChange={setManualEmployerName}
          onGradeChange={(key, grade) => setManualGrades({ ...manualGrades, [key]: grade })}
          onFileUpload={handleFileUpload}
          onClose={() => setManualEvalModal(false)}
          onSubmit={() => {
            if (!manualEmployerName.trim()) {
              addToast({ title: 'Eksik Alan', message: 'Lütfen yetkili adını giriniz.', variant: 'error' })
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
      <div className="space-y-6">
        <PageHeader
          title="Staj Defteri Değerlendirmeleri"
          description="Tamamlanan stajların günlük defter raporlarını, işveren sicil fişi notlarını inceleyin ve kesin not verin."
          backHref="/academic/dashboard"
          backLabel="Çalışma alanına dön"
        />

        <Panel>
          <div className="mt-2">
            <DataToolbar
              search={{
                value: search,
                onChange: (val) => {
                  setSearch(val)
                  setPage(1)
                },
                placeholder: 'Öğrenci adı, no veya firma ara…',
              }}
            />
          </div>

          {isLoading ? (
            <LoadingState label="Değerlendirme kuyruğu yükleniyor…" />
          ) : isError ? (
            <ErrorState
              title="Değerlendirmeler alınamadı"
              message="Veri yüklenirken bir hata meydana geldi."
              onRetry={() => void refetch()}
            />
          ) : data?.items.length === 0 ? (
            <EmptyState
              title="Değerlendirme bekleyen staj yok"
              message="Şu anda komisyon incelemesi bekleyen staj defteri bulunmamaktadır."
            />
          ) : (
            <div className="mt-4 space-y-4">
              <AcademicEvaluationQueueTable
                evaluations={data?.items ?? []}
                onSelect={(internshipId) => {
                  setSelectedInternshipId(internshipId)
                  setExpandedLogs({ 0: true })
                }}
              />
              <Pagination
                page={page}
                totalPages={totalPages}
                onPageChange={setPage}
              />
            </div>
          )}
        </Panel>
      </div>
    </>
  )
}
