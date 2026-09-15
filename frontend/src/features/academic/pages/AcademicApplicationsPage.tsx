import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Download,
  Eye,
  FileText,
  Building2,
  User,
  Calendar,
} from 'lucide-react'
import { api, normalizeApiError } from '../../../lib/api'
import { downloadBlob } from '../../../lib/download-blob'
import { DocumentTitle } from '../../../routes/pages'
import {
  PageHeader,
  Panel,
  DataToolbar,
  Table,
  Button,
  Badge,
  Modal,
  Textarea,
  Pagination,
  EmptyState,
  ErrorState,
  LoadingState,
  Tabs,
  DocumentPreviewModal,
} from '../../../components/ui'
import { useToast } from '../../../components/ui/useToast'

interface ApplicationListItem {
  id: string
  studentNumber: string
  studentName: string
  companyName: string
  startDate: string
  endDate: string
  submittedAt: string | null
  status: string
}

interface ApplicationDetail {
  id: string
  status: string
  startDate: string
  endDate: string
  createdAt: string
  updatedAt: string
  student: {
    id: string
    name: string
    studentNumber: string
    email: string
  }
  company: {
    id: string
    name: string
    taxNumber: string
    sgkNumber: string | null
    city: string
    contactEmail: string | null
  }
  documents: Array<{
    id: string
    documentTypeId: string
    documentTypeName: string
    originalFilename: string
    status: string
    versionNumber: number
    rejectionReason: string | null
    downloadUrl: string
  }>
  statusHistory: Array<{
    fromStatus: string
    toStatus: string
    reason: string | null
    changedAt: string
  }>
}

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
    queryFn: async () => {
      const res = await api.get<{
        items: ApplicationListItem[]
        total: number
        page: number
        limit: number
      }>('/academic/applications', {
        params: {
          status: activeStatus,
          search: search.trim() || undefined,
          page,
          limit: pageSize,
        },
      })
      return res.data
    },
  })

  // Fetch single application detail
  const detailQuery = useQuery({
    queryKey: ['academic', 'application', selectedAppId],
    queryFn: async () => {
      if (!selectedAppId) return null
      const res = await api.get<ApplicationDetail>(`/academic/applications/${selectedAppId}`)
      return res.data
    },
    enabled: Boolean(selectedAppId),
  })



  // Mutations
  const approveMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.post(`/academic/applications/${id}/approve`)
    },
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
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      await api.post(`/academic/applications/${id}/reject`, { reason })
    },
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
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      await api.post(`/academic/applications/${id}/request-revision`, { reason })
    },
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
      const cleanUrl = url.replace(/^\/api\/v1/, '')
      const response = await api.get<Blob>(cleanUrl, { responseType: 'blob' })
      downloadBlob(response.data, filename)
    } catch (err) {
      addToast({ variant: 'error', title: 'İndirme Hatası', message: normalizeApiError(err).message })
    }
  }

  const statusBadge = (st: string) => {
    switch (st) {
      case 'PENDING_COMMISSION':
        return <Badge variant="warning">Komisyon Onayı Bekliyor</Badge>
      case 'REVISION_REQUESTED':
      case 'REVISION':
        return <Badge variant="warning">Düzeltme İstendi</Badge>
      case 'APPROVED_PENDING_SGK':
        return <Badge variant="info">SGK Bekliyor</Badge>
      case 'ONGOING':
        return <Badge variant="success">Staj Devam Ediyor</Badge>
      case 'REJECTED':
        return <Badge variant="danger">Reddedildi</Badge>
      case 'COMPLETED':
        return <Badge variant="success">Tamamlandı</Badge>
      default:
        return <Badge variant="neutral">{st}</Badge>
    }
  }

  const columns = [
    {
      key: 'studentNumber',
      header: 'ÖĞRENCİ NO',
      render: (row: ApplicationListItem) => (
        <span className="font-mono text-sm font-semibold text-navy">{row.studentNumber}</span>
      ),
    },
    {
      key: 'studentName',
      header: 'AD SOYAD',
      render: (row: ApplicationListItem) => (
        <span className="font-semibold text-gray-900">{row.studentName}</span>
      ),
    },
    {
      key: 'companyName',
      header: 'FİRMA',
      render: (row: ApplicationListItem) => (
        <span className="text-gray-700">{row.companyName}</span>
      ),
    },
    {
      key: 'dates',
      header: 'TARİH ARALIĞI',
      render: (row: ApplicationListItem) => (
        <span className="tabular-nums text-xs text-gray-600">
          {row.startDate} &rarr; {row.endDate}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'DURUM',
      render: (row: ApplicationListItem) => statusBadge(row.status),
    },
    {
      key: 'actions',
      header: 'İŞLEMLER',
      render: (row: ApplicationListItem) => (
        <Button
          variant="outline"
          onClick={() => setSelectedAppId(row.id)}
          className="flex items-center gap-1.5"
        >
          <Eye className="h-3.5 w-3.5" />
          <span>İncele</span>
        </Button>
      ),
    },
  ]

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
              <Table columns={columns} data={data?.items ?? []} />
              <Pagination
                page={page}
                totalPages={totalPages}
                onPageChange={setPage}
              />
            </div>
          )}
        </Panel>
      </div>

      {/* DETAIL MODAL */}
      <Modal
        open={Boolean(selectedAppId)}
        onClose={() => setSelectedAppId(null)}
        title="Staj Başvuru İncelemesi"
      >
        {detailQuery.isLoading ? (
          <LoadingState label="Başvuru detayları yükleniyor…" />
        ) : detailQuery.data ? (
          <div className="space-y-6">
            {/* Student & Company info grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-gray-200 p-4 bg-gray-50/50">
                <div className="flex items-center gap-2 font-bold text-navy text-sm border-b pb-2">
                  <User className="h-4 w-4 text-navy" />
                  <span>Öğrenci Bilgileri</span>
                </div>
                <div className="mt-3 space-y-1.5 text-xs">
                  <p><strong className="text-gray-600">Ad Soyad:</strong> {detailQuery.data.student.name}</p>
                  <p><strong className="text-gray-600">Öğrenci No:</strong> {detailQuery.data.student.studentNumber}</p>
                  <p><strong className="text-gray-600">E-posta:</strong> {detailQuery.data.student.email}</p>
                </div>
              </div>

              <div className="rounded-lg border border-gray-200 p-4 bg-gray-50/50">
                <div className="flex items-center gap-2 font-bold text-navy text-sm border-b pb-2">
                  <Building2 className="h-4 w-4 text-navy" />
                  <span>İşletme / Kurum Bilgileri</span>
                </div>
                <div className="mt-3 space-y-1.5 text-xs">
                  <p><strong className="text-gray-600">Firma Adı:</strong> {detailQuery.data.company.name}</p>
                  <p><strong className="text-gray-600">Vergi No:</strong> {detailQuery.data.company.taxNumber}</p>
                  <p><strong className="text-gray-600">SGK No:</strong> {detailQuery.data.company.sgkNumber || '—'}</p>
                  <p><strong className="text-gray-600">Şehir:</strong> {detailQuery.data.company.city}</p>
                  <p><strong className="text-gray-600">İletişim:</strong> {detailQuery.data.company.contactEmail || '—'}</p>
                </div>
              </div>
            </div>

            {/* Dates & Status */}
            <div className="rounded-lg border border-gray-200 p-4">
              <div className="flex items-center justify-between border-b pb-2">
                <div className="flex items-center gap-2 font-bold text-navy text-sm">
                  <Calendar className="h-4 w-4 text-navy" />
                  <span>Staj Dönemi ve Durumu</span>
                </div>
                {statusBadge(detailQuery.data.status)}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-gray-500">Başlangıç Tarihi:</span>
                  <p className="font-semibold text-gray-900 mt-0.5">{detailQuery.data.startDate}</p>
                </div>
                <div>
                  <span className="text-gray-500">Bitiş Tarihi:</span>
                  <p className="font-semibold text-gray-900 mt-0.5">{detailQuery.data.endDate}</p>
                </div>
              </div>
            </div>

            {/* Documents List */}
            <div className="rounded-lg border border-gray-200 p-4">
              <div className="flex items-center gap-2 font-bold text-navy text-sm border-b pb-2">
                <FileText className="h-4 w-4 text-navy" />
                <span>Yüklenen Başvuru Belgeleri</span>
              </div>
              <div className="mt-3 divide-y divide-gray-100">
                {detailQuery.data.documents.length === 0 ? (
                  <p className="py-2 text-xs text-gray-500">Henüz belge yüklenmemiş.</p>
                ) : (
                  detailQuery.data.documents.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between py-2.5 text-xs">
                      <div>
                        <p className="font-semibold text-gray-900">{doc.documentTypeName}</p>
                        <p className="text-[11px] text-gray-500">{doc.originalFilename} (v{doc.versionNumber})</p>
                        {doc.rejectionReason && (
                          <p className="text-[11px] text-red-600 mt-0.5">Revizyon gerekçesi: {doc.rejectionReason}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => setPreviewDocument({ url: doc.downloadUrl, filename: doc.originalFilename })} className="inline-flex items-center gap-1 rounded border border-navy/30 px-2.5 py-1 text-xs font-semibold text-navy hover:bg-navy/5 transition">Görüntüle</button>
                        <button
                          type="button"
                          onClick={() => void handleDownloadDoc(doc.downloadUrl, doc.originalFilename)}
                          className="inline-flex items-center gap-1 rounded border border-gray-300 px-2.5 py-1 text-xs font-semibold text-navy hover:bg-gray-50 transition"
                        >
                          <Download className="h-3 w-3" />
                          <span>İndir</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Action Bar */}
            {detailQuery.data.status === 'PENDING_COMMISSION' && (
              <div className="flex flex-wrap items-center justify-end gap-3 border-t pt-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    setReasonModal({ open: true, type: 'REVISION', appId: detailQuery.data!.id })
                    setReasonText('')
                    setReasonError(null)
                  }}
                  className="flex items-center gap-1.5 text-navy border-gray-300 hover:bg-gray-50"
                >
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  <span>Düzeltme İste</span>
                </Button>

                <Button
                  variant="danger"
                  onClick={() => {
                    setReasonModal({ open: true, type: 'REJECT', appId: detailQuery.data!.id })
                    setReasonText('')
                    setReasonError(null)
                  }}
                  className="flex items-center gap-1.5"
                >
                  <XCircle className="h-4 w-4" />
                  <span>Reddet</span>
                </Button>

                <Button
                  variant="primary"
                  onClick={() => approveMutation.mutate(detailQuery.data!.id)}
                  disabled={approveMutation.isPending}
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

      {/* REASON MODAL (Reject or Revision) */}
      <Modal
        open={reasonModal.open}
        onClose={() => setReasonModal({ open: false, type: 'REJECT', appId: null })}
        title={reasonModal.type === 'REJECT' ? 'Başvuruyu Reddet' : 'Düzeltme Talep Et'}
      >
        <div className="space-y-4">
          <p className="text-xs text-gray-600">
            {reasonModal.type === 'REJECT'
              ? 'Öğrencinin staj başvurusu reddedilecektir. Lütfen resmi ret gerekçesini belirtiniz (en az 10 karakter).'
              : 'Öğrencinin başvuru formu düzenlemeye açılacak ve gerekçe e-posta ile iletilecektir (en az 10 karakter).'}
          </p>

          <div>
            <Textarea
              label="Gerekçe Açıklaması *"
              rows={4}
              value={reasonText}
              error={reasonError || undefined}
              onChange={(e) => {
                setReasonText(e.target.value)
                if (reasonError) setReasonError(null)
              }}
              placeholder="Gerekçenizi detaylı olarak yazınız…"
            />
          </div>

          <div className="flex justify-end gap-2 border-t pt-3">
            <Button
              variant="outline"
              onClick={() => setReasonModal({ open: false, type: 'REJECT', appId: null })}
            >
              Vazgeç
            </Button>
            <Button
              variant={reasonModal.type === 'REJECT' ? 'danger' : 'primary'}
              onClick={handleReasonSubmit}
              disabled={rejectMutation.isPending || revisionMutation.isPending}
            >
              {reasonModal.type === 'REJECT' ? 'Reddi Onayla' : 'Düzeltme Gönder'}
            </Button>
          </div>
        </div>
      </Modal>
      <DocumentPreviewModal
        open={Boolean(previewDocument)}
        onClose={() => setPreviewDocument(null)}
        documentUrl={previewDocument?.url || ''}
        filename={previewDocument?.filename || 'belge'}
      />
    </>
  )
}
