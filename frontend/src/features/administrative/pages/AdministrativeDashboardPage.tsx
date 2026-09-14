import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, BriefcaseBusiness, CalendarClock, ShieldAlert } from 'lucide-react'
import { Button, EmptyState, ErrorState, LoadingState, PageHeader, Panel, Table } from '../../../components/ui'
import { api, unwrapPaginated } from '../../../lib/api'
import { DocumentTitle } from '../../../routes/pages'
import { SgkProcessingModal, type SgkItemContext } from '../components/SgkProcessingModal'

interface SgkRow extends SgkItemContext {
  documentPath?: string | null
  internshipStatus?: string
}

export function AdministrativeDashboardPage() {
  const queryClient = useQueryClient()
  const [selectedRow, setSelectedRow] = useState<SgkRow | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  const query = useQuery({
    queryKey: ['sgk', 'administrative', 'dashboard'],
    queryFn: async () => {
      const response = await api.get<SgkRow[] | { items: SgkRow[] }>('/sgk', { params: { pageSize: 100 } })
      return unwrapPaginated(response.data)
    },
  })

  const rows = query.data ?? []

  // 1. SGK Bekleyen: pending records awaiting completion
  const pendingRows = rows.filter((r) => r.status !== 'ACTIVE' || r.internshipStatus === 'APPROVED_PENDING_SGK')
  const pendingCount = pendingRows.length

  // 2. Aktif Stajlar: ongoing / active records
  const activeCount = rows.filter((r) => r.status === 'ACTIVE' || r.internshipStatus === 'ONGOING').length

  // 3. Yaklaşan Bitişler: records where endDate is within the next 14 days
  const now = new Date()
  const in14Days = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000)
  const upcomingEndingCount = rows.filter((r) => {
    if (!r.endDate) return false
    const end = new Date(r.endDate)
    return end >= now && end <= in14Days
  }).length

  const handleOpenModal = (row: SgkRow) => {
    setSelectedRow(row)
    setModalOpen(true)
  }

  const handleRefresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['sgk'] })
    await queryClient.invalidateQueries({ queryKey: ['internships'] })
  }

  const columns = [
    {
      key: 'studentName',
      header: 'ÖĞRENCİ ADI',
      render: (row: SgkRow) => <span className="font-semibold text-navy">{row.studentName || '—'}</span>,
    },
    {
      key: 'studentNumber',
      header: 'ÖĞRENCİ NUMARASI',
      render: (row: SgkRow) => <span className="tabular-nums text-gray-700">{row.studentNumber || '—'}</span>,
    },
    {
      key: 'dates',
      header: 'STAJ (BAŞLANGIÇ-BİTİŞ)',
      render: (row: SgkRow) => (
        <span className="tabular-nums text-gray-600">
          {row.startDate ? `${row.startDate} — ${row.endDate}` : '—'}
        </span>
      ),
    },
    {
      key: 'companyName',
      header: 'FİRMA',
      render: (row: SgkRow) => <span className="font-medium text-gray-800">{row.companyName || '—'}</span>,
    },
    {
      key: 'actions',
      header: 'İŞLEMLER',
      render: (row: SgkRow) => (
        <Button
          variant="primary"
          className="text-xs"
          onClick={() => handleOpenModal(row)}
        >
          SGK Kaydını Tamamla
        </Button>
      ),
    },
  ]

  return (
    <>
      <DocumentTitle title="İdari Personel Çalışma Alanı" />
      <PageHeader
        title="İdari Personel Çalışma Alanı"
        description="Bölümünüzün SGK giriş işlemlerini ve aktif staj süreçlerini takip edin."
        actions={
          <Link
            to="/admin-staff/sgk-queue"
            className="inline-flex items-center gap-1.5 rounded-md border border-navy/20 bg-white px-3.5 py-2 text-sm font-semibold text-navy shadow-sm transition hover:bg-navy hover:text-white focus:outline-none focus:ring-2 focus:ring-navy"
          >
            <span>SGK Kuyruğuna Git</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />

      {query.isLoading ? (
        <LoadingState label="Çalışma alanı verileri yükleniyor" />
      ) : query.isError ? (
        <ErrorState
          title="Veriler alınamadı"
          message="SGK kuyruk bilgileri yüklenirken bir hata oluştu."
          onRetry={() => void query.refetch()}
        />
      ) : (
        <>
          {/* KPI Cards: 3 cards, single row on desktop, stacked on mobile */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* KPI 1: SGK Bekleyen */}
            <Link
              to="/admin-staff/sgk-queue"
              className={`block rounded-md border bg-white p-4 shadow-sm transition hover:shadow-md hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-navy ${
                pendingCount > 0 ? 'border-l-4 border-l-red border-red/30' : 'border-gray-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold tracking-wider text-gray-500 uppercase">SGK Bekleyen</p>
                <ShieldAlert className={`h-5 w-5 ${pendingCount > 0 ? 'text-red' : 'text-gray-400'}`} aria-hidden="true" />
              </div>
              <p className="mt-2 text-3xl font-bold tabular-nums text-navy">{pendingCount}</p>
              <p className="mt-1 text-xs text-gray-500">İşlem bekleyen sigorta girişleri →</p>
            </Link>

            {/* KPI 2: Aktif Stajlar */}
            <Link
              to="/admin-staff/internships?status=ONGOING"
              className="block rounded-md border border-gray-200 bg-white p-4 shadow-sm transition hover:shadow-md hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-navy"
            >
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold tracking-wider text-gray-500 uppercase">Aktif Stajlar</p>
                <BriefcaseBusiness className="h-5 w-5 text-navy/70" aria-hidden="true" />
              </div>
              <p className="mt-2 text-3xl font-bold tabular-nums text-navy">{activeCount}</p>
              <p className="mt-1 text-xs text-gray-500">Bölümde devam eden staj sayısı →</p>
            </Link>

            {/* KPI 3: Yaklaşan Bitişler */}
            <Link
              to="/admin-staff/internships?status=ONGOING"
              className="block rounded-md border border-gray-200 bg-white p-4 shadow-sm transition hover:shadow-md hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-navy"
            >
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold tracking-wider text-gray-500 uppercase">Yaklaşan Bitişler</p>
                <CalendarClock className="h-5 w-5 text-navy/70" aria-hidden="true" />
              </div>
              <p className="mt-2 text-3xl font-bold tabular-nums text-navy">{upcomingEndingCount}</p>
              <p className="mt-1 text-xs text-gray-500">Önümüzdeki 14 gün içinde tamamlanacak →</p>
            </Link>
          </div>

          {/* Active Queue Table */}
          <Panel
            className="mt-6"
            title="Aktif İşlem Kuyruğu"
            description="SGK girişi ve işe giriş bildirgesi bekleyen onaylı staj başvuruları."
          >
            {pendingRows.length === 0 ? (
              <EmptyState
                title="İşlem Bekleyen Kayıt Yok"
                message="Şu anda işlem bekleyen SGK kaydı yok."
              />
            ) : (
              <div className="overflow-x-auto">
                <Table
                  caption="İşlem bekleyen SGK kayıtları"
                  columns={columns}
                  data={pendingRows}
                  rowKey={(row) => row.id}
                />
              </div>
            )}
          </Panel>
        </>
      )}

      {/* SGK Processing Modal */}
      <SgkProcessingModal
        open={modalOpen}
        row={selectedRow}
        onClose={() => setModalOpen(false)}
        onSuccess={handleRefresh}
      />
    </>
  )
}
