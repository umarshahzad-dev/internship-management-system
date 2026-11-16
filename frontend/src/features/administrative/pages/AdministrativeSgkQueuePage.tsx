import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { Button, DataToolbar, DocumentPreviewModal, EmptyState, ErrorState, LoadingState, PageHeader, Panel, Pagination, Select } from '../../../components/ui'
import { downloadBlob } from '../../../lib/download-blob'
import { DocumentTitle } from '../../../routes/pages'
import { AdministrativeSgkQueueTable, type SgkQueueItem } from '../components/AdministrativeSgkQueueTable'
import { SgkProcessingModal } from '../components/SgkProcessingModal'
import { matchesAdministrativeSgkSearch } from '../model/administrative-sgk-search'
import {
  exportAdministrativeSgkQueue,
  fetchSgkDocument,
} from '../../sgk'
import { useAdministrativeSgkQueue } from '../hooks'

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

  const query = useAdministrativeSgkQueue<SgkQueueItem>()

  const allRows = query.data ?? []

  // Filter by search (studentName or studentNumber) and status
  const filteredRows = allRows.filter((row) => {
    const matchesSearch = matchesAdministrativeSgkSearch(row, search)
    const matchesStatus = !statusFilter || row.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize))
  const paginatedRows = filteredRows.slice((page - 1) * pageSize, page * pageSize)

  const handleDownloadExcel = async () => {
    setDownloading(true)
    try {
      const blob = await exportAdministrativeSgkQueue()
      downloadBlob(blob, 'KTUN_SGK_Kuyrugu.xlsx')
    } catch {
      // Handled via standard API error normalization
    } finally {
      setDownloading(false)
    }
  }

  const handleDownloadDocument = async (id: string, studentName?: string) => {
    try {
      const blob = await fetchSgkDocument(id)
      const safeName = (studentName || 'ogrenci').replace(/\s+/g, '_')
      downloadBlob(blob, `SGK_Ise_Giris_${safeName}.pdf`)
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
              <AdministrativeSgkQueueTable
                rows={paginatedRows}
                onComplete={handleOpenModal}
                onPreview={setPreviewRow}
                onDownloadDocument={(row) =>
                  void handleDownloadDocument(row.id, row.studentName)
                }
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
