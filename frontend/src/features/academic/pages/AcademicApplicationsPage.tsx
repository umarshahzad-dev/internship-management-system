import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { normalizeApiError } from '../../../lib/api'
import { downloadApplicationDocument } from '../api'
import { downloadBlob } from '../../../lib/download-blob'
import { DocumentTitle } from '../../../components/ui'
import {
  PageHeader,
  Panel,
  DataToolbar,
  Pagination,
  EmptyState,
  ErrorState,
  LoadingState,
  Tabs,
  DocumentPreviewModal,
} from '../../../components/ui'
import { useToast } from '../../../components/ui/useToast'
import { AcademicApplicationDetailModal } from '../components/AcademicApplicationDetailModal'
import { AcademicApplicationReasonModal } from '../components/AcademicApplicationReasonModal'
import { AcademicApplicationsTable } from '../components/AcademicApplicationsTable'
import {
  useAcademicApplicationActions,
  useAcademicApplicationDetail,
  useAcademicApplications,
} from '../hooks'

export function AcademicApplicationsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeStatus = searchParams.get('status') || 'PENDING_COMMISSION'
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 15

  const { addToast } = useToast()

  // Modals state
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null)
  const [previewDocument, setPreviewDocument] = useState<{ url: string; filename: string } | null>(null)
  const { data, isLoading, isError, refetch } = useAcademicApplications(
    activeStatus,
    search,
    page,
    pageSize,
  )
  const detailQuery = useAcademicApplicationDetail(selectedAppId)
  const applicationActions = useAcademicApplicationActions(() => setSelectedAppId(null))
  const {
    reasonModal,
    reasonText,
    reasonError,
    approveMutation,
    rejectMutation,
    revisionMutation,
  } = applicationActions

  const handleDownloadDoc = async (url: string, filename: string) => {
    try {
      const blob = await downloadApplicationDocument(url)
      downloadBlob(blob, filename)
    } catch (err) {
      addToast({ variant: 'error', title: 'İndirme Hatası', message: normalizeApiError(err).message })
    }
  }

  const tabs = [
    { id: 'PENDING_COMMISSION', label: 'Onay Bekleyenler' },
    { id: 'REVISION_REQUESTED', label: 'Düzeltme İstenenler' },
    { id: 'ALL', label: 'Tüm Başvurular' },
  ]

  const totalPages = data ? Math.max(1, Math.ceil(data.total / pageSize)) : 1

  return (
    <>
      <DocumentTitle title="Staj Başvuru Onayları" />
      <div className="space-y-6">
        <PageHeader
          title="Staj Başvuru Onayları"
          description="Bölüm öğrencileri tarafından sisteme yüklenen staj başvuru evraklarını inceleyin, onaylayın veya revizyon talep edin."
          backHref="/academic/dashboard"
          backLabel="Çalışma alanına dön"
        />

        <Panel>
          <div className="border-b border-gray-200">
            <Tabs
              items={tabs}
              value={activeStatus}
              onValueChange={(tabId) => {
                setSearchParams({ status: tabId })
                setPage(1)
              }}
            />
          </div>

          <div className="mt-4">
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
            <LoadingState label="Başvurular yükleniyor…" />
          ) : isError ? (
            <ErrorState
              title="Başvurular alınamadı"
              message="Veri yüklenirken bir hata meydana geldi."
              onRetry={() => void refetch()}
            />
          ) : data?.items.length === 0 ? (
            <EmptyState
              title="Başvuru bulunamadı"
              message="Seçilen filtre ve arama kriterlerine uygun staj başvurusu kaydı yok."
            />
          ) : (
            <div className="mt-4 space-y-4">
              <AcademicApplicationsTable
                applications={data?.items ?? []}
                onReview={setSelectedAppId}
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

      <AcademicApplicationDetailModal
        open={Boolean(selectedAppId)}
        isLoading={detailQuery.isLoading}
        application={detailQuery.data}
        isApproving={approveMutation.isPending}
        onClose={() => setSelectedAppId(null)}
        onPreviewDocument={(url, filename) => setPreviewDocument({ url, filename })}
        onDownloadDocument={(url, filename) => void handleDownloadDoc(url, filename)}
        onRequestRevision={(applicationId) => {
          applicationActions.openReasonModal('REVISION', applicationId)
        }}
        onReject={(applicationId) => {
          applicationActions.openReasonModal('REJECT', applicationId)
        }}
        onApprove={(applicationId) => approveMutation.mutate(applicationId)}
      />

      <AcademicApplicationReasonModal
        open={reasonModal.open}
        type={reasonModal.type}
        reason={reasonText}
        error={reasonError}
        isPending={rejectMutation.isPending || revisionMutation.isPending}
        onReasonChange={applicationActions.handleReasonChange}
        onClose={applicationActions.closeReasonModal}
        onSubmit={applicationActions.handleReasonSubmit}
      />
      <DocumentPreviewModal
        open={Boolean(previewDocument)}
        onClose={() => setPreviewDocument(null)}
        documentUrl={previewDocument?.url || ''}
        filename={previewDocument?.filename || 'belge'}
      />
    </>
  )
}
