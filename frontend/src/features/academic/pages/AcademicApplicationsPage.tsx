import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { normalizeApiError } from '../../../lib/api'
import {
  approveApplication,
  downloadApplicationDocument,
  fetchApplication,
  fetchApplications,
  rejectApplication,
  requestApplicationRevision,
} from '../api'
import { downloadBlob } from '../../../lib/download-blob'
import { DocumentTitle } from '../../../routes/pages'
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

export function AcademicApplicationsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeStatus = searchParams.get('status') || 'PENDING_COMMISSION'
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 15

  const queryClient = useQueryClient()
  const { addToast } = useToast()

  // Modals state
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null)
  const [previewDocument, setPreviewDocument] = useState<{ url: string; filename: string } | null>(null)
  const [reasonModal, setReasonModal] = useState<{
    open: boolean
    type: 'REJECT' | 'REVISION'
    appId: string | null
  }>({
    open: false,
    type: 'REJECT',
    appId: null,
  })
  const [reasonText, setReasonText] = useState('')
  const [reasonError, setReasonError] = useState<string | null>(null)

  // Fetch applications list
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['academic', 'applications', activeStatus, search, page],
    queryFn: () => fetchApplications({
      status: activeStatus,
      search: search.trim() || undefined,
      page,
      limit: pageSize,
    }),
  })

  // Fetch single application detail
  const detailQuery = useQuery({
    queryKey: ['academic', 'application', selectedAppId],
    queryFn: async () => {
      if (!selectedAppId) return null
      return fetchApplication(selectedAppId)
    },
    enabled: Boolean(selectedAppId),
  })



  // Mutations
  const approveMutation = useMutation({
    mutationFn: approveApplication,
    onSuccess: () => {
      addToast({ title: 'Başvuru onaylandı', message: 'Staj SGK işlem kuyruğuna aktarıldı.', variant: 'success' })
      void queryClient.invalidateQueries({ queryKey: ['academic'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      setSelectedAppId(null)
    },
    onError: (err: any) => {
      addToast({ title: 'İşlem Başarısız', message: err.message || 'Onay verilirken hata oluştu.', variant: 'error' })
    },
  })

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      rejectApplication(id, reason),
    onSuccess: () => {
      addToast({ title: 'Başvuru reddedildi', message: 'Gerekçe öğrenciye bildirildi.', variant: 'success' })
      void queryClient.invalidateQueries({ queryKey: ['academic'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      setReasonModal({ open: false, type: 'REJECT', appId: null })
      setReasonText('')
      setSelectedAppId(null)
    },
    onError: (err: any) => {
      addToast({ title: 'İşlem Başarısız', message: err.message || 'Hata oluştu.', variant: 'error' })
    },
  })

  const revisionMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      requestApplicationRevision(id, reason),
    onSuccess: () => {
      addToast({ title: 'Düzeltme talep edildi', message: 'Öğrencinin başvuru taslağı düzenlemeye açıldı.', variant: 'success' })
      void queryClient.invalidateQueries({ queryKey: ['academic'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      setReasonModal({ open: false, type: 'REVISION', appId: null })
      setReasonText('')
      setSelectedAppId(null)
    },
    onError: (err: any) => {
      addToast({ title: 'İşlem Başarısız', message: err.message || 'Hata oluştu.', variant: 'error' })
    },
  })

  const handleReasonSubmit = () => {
    if (reasonText.trim().length < 10) {
      setReasonError('Lütfen en az 10 karakterlik açıklayıcı bir gerekçe giriniz.')
      return
    }
    setReasonError(null)
    if (!reasonModal.appId) return

    if (reasonModal.type === 'REJECT') {
      rejectMutation.mutate({ id: reasonModal.appId, reason: reasonText.trim() })
    } else {
      revisionMutation.mutate({ id: reasonModal.appId, reason: reasonText.trim() })
    }
  }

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
          setReasonModal({ open: true, type: 'REVISION', appId: applicationId })
          setReasonText('')
          setReasonError(null)
        }}
        onReject={(applicationId) => {
          setReasonModal({ open: true, type: 'REJECT', appId: applicationId })
          setReasonText('')
          setReasonError(null)
        }}
        onApprove={(applicationId) => approveMutation.mutate(applicationId)}
      />

      <AcademicApplicationReasonModal
        open={reasonModal.open}
        type={reasonModal.type}
        reason={reasonText}
        error={reasonError}
        isPending={rejectMutation.isPending || revisionMutation.isPending}
        onReasonChange={(reason) => {
          setReasonText(reason)
          if (reasonError) setReasonError(null)
        }}
        onClose={() => setReasonModal({ open: false, type: 'REJECT', appId: null })}
        onSubmit={handleReasonSubmit}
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
