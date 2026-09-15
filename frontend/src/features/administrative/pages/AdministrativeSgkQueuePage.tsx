import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Download, FileDown } from 'lucide-react'
import { Badge, Button, DataToolbar, DocumentPreviewModal, EmptyState, ErrorState, LoadingState, PageHeader, Panel, Pagination, Select, Table } from '../../../components/ui'
import { api, unwrapPaginated } from '../../../lib/api'
import { downloadBlob } from '../../../lib/download-blob'
import { DocumentTitle } from '../../../routes/pages'
import { SgkProcessingModal, type SgkItemContext } from '../components/SgkProcessingModal'

interface SgkQueueItem extends SgkItemContext {
  documentPath?: string | null
  internshipStatus?: string
}

const statusOptions = [
  { value: '', label: 'Tümü' },
  { value: 'PENDING', label: 'Bekliyor (PENDING)' },
  { value: 'SUBMITTED', label: 'Gönderildi (SUBMITTED)' },
  { value: 'ACTIVE', label: 'Aktif (ACTIVE)' },
]

export function AdministrativeSgkQueuePage() {
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState(() => searchParams.get('q') || '')
  const [statusFilter, setStatusFilter] = useState(() => searchParams.get('status') || 'PENDING')
  const [page, setPage] = useState(1)
  const pageSize = 15
  const [downloading, setDownloading] = useState(false)
  const [selectedRow, setSelectedRow] = useState<SgkQueueItem | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [previewRow, setPreviewRow] = useState<SgkQueueItem | null>(null)

  const query = useQuery({
    queryKey: ['sgk', 'administrative', 'queue'],
    queryFn: async () => {
      const response = await api.get<SgkQueueItem[] | { items: SgkQueueItem[] }>('/sgk', {
        params: { pageSize: 200 },
      })
      return unwrapPaginated(response.data)
    },
  })

  const allRows = query.data ?? []

  // Filter by search (studentName or studentNumber) and status
  const filteredRows = allRows.filter((row) => {
    const q = search.trim().toLocaleLowerCase('tr-TR')
    const matchesSearch =
      !q ||
      (row.studentName?.toLocaleLowerCase('tr-TR').includes(q) ?? false) ||
      (row.studentNumber?.toLocaleLowerCase('tr-TR').includes(q) ?? false) ||
      (row.companyName?.toLocaleLowerCase('tr-TR').includes(q) ?? false)
    const matchesStatus = !statusFilter || row.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize))
  const paginatedRows = filteredRows.slice((page - 1) * pageSize, page * pageSize)

  const handleDownloadExcel = async () => {
    setDownloading(true)
    try {
      const response = await api.get<Blob>('/admin-staff/sgk/export', { responseType: 'blob' })
      downloadBlob(response.data, 'KTUN_SGK_Kuyrugu.xlsx')
    } catch {
      // Handled via standard API error normalization
    } finally {
      setDownloading(false)
    }
  }

  const handleDownloadDocument = async (id: string, studentName?: string) => {
    try {
      const response = await api.get<Blob>(`/sgk/${id}/document`, { responseType: 'blob' })
      const safeName = (studentName || 'ogrenci').replace(/\s+/g, '_')
      downloadBlob(response.data, `SGK_Ise_Giris_${safeName}.pdf`)
    } catch {
      // Error downloading document
    }
  }

  const handleOpenModal = (row: SgkQueueItem) => {
    setSelectedRow(row)
    setModalOpen(true)
  }

  const handleRefresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['sgk'] })
  }

  const columns = [
    {
      key: "studentName",
      header: "ÖĞRENCİ ADI",
      render: (row: SgkQueueItem) =>
        row.studentName && row.studentId ? (
          <Link
            to={`/admin-staff/students/${row.studentId}/file`}
            className="font-semibold text-navy underline hover:text-red"
          >
            {row.studentName}
          </Link>
        ) : (
          <span>{row.studentName || "—"}</span>
        ),
    },
    {
      key: "studentNumber",
      header: "ÖĞRENCİ NUMARASI",
      render: (row: SgkQueueItem) => (
        <span className="tabular-nums text-gray-700">
          {row.studentNumber || "—"}
        </span>
      ),
    },
    {
      key: "dates",
      header: "STAJ (BAŞLANGIÇ-BİTİŞ)",
      render: (row: SgkQueueItem) => (
        <span className="tabular-nums text-gray-600">
          {row.startDate ? `${row.startDate} — ${row.endDate}` : "—"}
        </span>
      ),
    },
    {
      key: "companyName",
      header: "FİRMA",
      render: (row: SgkQueueItem) => (
        <span className="font-medium text-gray-800">
          {row.companyName || "—"}
        </span>
      ),
    },
    {
      key: "status",
      header: "SGK DURUMU",
      render: (row: SgkQueueItem) => {
        const variant =
          row.status === "ACTIVE"
            ? "success"
            : row.status === "SUBMITTED"
              ? "warning"
              : "danger";
        const label =
          row.status === "ACTIVE"
            ? "Aktif"
            : row.status === "SUBMITTED"
              ? "Gönderildi"
              : "Bekliyor";
        return <Badge variant={variant}>{label}</Badge>;
      },
    },
    {
      key: "actions",
      header: "İŞLEMLER",
      render: (row: SgkQueueItem) => (
        <div className="flex items-center gap-2">
          {row.status !== "ACTIVE" ? (
            <Button
              variant="primary"
              className="text-xs"
              onClick={() => handleOpenModal(row)}
            >
              SGK Kaydını Tamamla
            </Button>
          ) : (
            <span className="text-xs text-emerald-700 font-semibold">
              Tamamlandı
            </span>
          )}
          {row.documentPath ? (
            <>
              <button
                type="button"
                onClick={() => setPreviewRow(row)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-navy underline hover:text-red transition"
              >
                Görüntüle
              </button>
              <button
                type="button"
                onClick={() =>
                  void handleDownloadDocument(row.id, row.studentName)
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-navy underline hover:text-red transition"
                title="SGK İşe Giriş Bildirgesini İndir"
              >
                <FileDown className="h-4 w-4" aria-hidden="true" />
                <span>Belgeyi İndir</span>
              </button>
            </>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <>
      <DocumentTitle title="SGK İşlemleri" />
      <PageHeader
        title="SGK İşlemleri"
        description="Bölümünüz stajyerlerinin sigorta giriş işlemlerini ve SGK bildirgelerini yönetin."
        backHref="/admin-staff/dashboard"
        backLabel="Çalışma alanına dön"
        actions={
          <Button
            variant="secondary"
            loading={downloading}
            disabled={downloading || filteredRows.length === 0}
            onClick={() => void handleDownloadExcel()}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>SGK Listesini İndir (Excel)</span>
          </Button>
        }
      />

      <Panel>
        <DataToolbar
          search={{
            value: search,
            onChange: (val) => {
              setSearch(val)
              setPage(1)
              const next = new URLSearchParams(searchParams)
              if (val) next.set('q', val); else next.delete('q')
              next.set('page', '1')
              setSearchParams(next)
            },
            placeholder: 'Öğrenci adı, no veya firma ara…',
          }}
          filters={
            <div className="flex items-center gap-2">
              <Select
                label="Durum"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value)
                  setPage(1)
                  const next = new URLSearchParams(searchParams)
                  if (e.target.value) next.set('status', e.target.value); else next.delete('status')
                  next.set('page', '1')
                  setSearchParams(next)
                }}
                options={statusOptions}
              />
            </div>
          }
        />

        {query.isLoading ? (
          <LoadingState label="SGK kuyruğu yükleniyor" />
        ) : query.isError ? (
          <ErrorState
            title="Kayıtlar alınamadı"
            message="SGK kuyruğu yüklenirken bir sorun oluştu."
            onRetry={() => void query.refetch()}
          />
        ) : filteredRows.length === 0 ? (
          <EmptyState
            title="Kayıt bulunamadı"
            message={search || statusFilter ? 'Arama ölçütlerinize uygun SGK kaydı bulunamadı.' : 'Henüz işlem görecek SGK kaydı yok.'}
          />
        ) : (
          <>
            <div className="mt-4 overflow-x-auto">
              <Table
                caption="SGK işlem kuyruğu"
                columns={columns}
                data={paginatedRows}
                rowKey={(row) => row.id}
              />
            </div>
            <Pagination
              className="mt-4 justify-end"
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </>
        )}
      </Panel>

      <SgkProcessingModal
        open={modalOpen}
        row={selectedRow}
        onClose={() => setModalOpen(false)}
        onSuccess={handleRefresh}
      />
      <DocumentPreviewModal
        open={Boolean(previewRow)}
        onClose={() => setPreviewRow(null)}
        documentUrl={previewRow ? `/sgk/${previewRow.id}/document` : ''}
        filename={previewRow ? `SGK_Ise_Giris_${previewRow.studentName || 'ogrenci'}.pdf` : 'sgk.pdf'}
        mimeType="application/pdf"
      />
    </>
  )
}
