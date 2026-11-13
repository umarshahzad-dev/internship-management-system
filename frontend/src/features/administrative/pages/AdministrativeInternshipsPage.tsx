import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  DataToolbar,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  Panel,
  Pagination,
  Select,
} from '../../../components/ui'
import { fetchAdministrativeSgkRows, fetchSgkDocument } from '../../sgk/api/sgk'
import { downloadBlob } from '../../../lib/download-blob'
import { DocumentTitle } from '../../../routes/pages'
import { AdministrativeInternshipDetailModal } from '../components/AdministrativeInternshipDetailModal'
import { AdministrativeInternshipsTable } from '../components/AdministrativeInternshipsTable'
import { matchesInternshipEndingWindow } from '../model/internship-ending-window'
import { matchesAdministrativeSgkSearch } from '../model/administrative-sgk-search'
import type { InternshipArchiveItem } from '../components/AdministrativeInternshipsTable'

const statusOptions = [
  { value: '', label: 'Tüm Durumlar' },
  { value: 'APPROVED_PENDING_SGK', label: 'SGK Giriş Onayı Bekleyen' },
  { value: 'ONGOING', label: 'Aktif Devam Eden Staj' },
  { value: 'EVALUATION', label: 'Staj Defteri Değerlendirme' },
  { value: 'GRADED', label: 'Notlandırıldı' },
  { value: 'COMPLETED', label: 'Tamamlandı / Arşivlendi' },
]

const termOptions = [
  { value: '', label: 'Tüm Dönemler' },
  { value: '2026', label: '2026 Yılı' },
  { value: '2027', label: '2027 Yılı' },
]

export function AdministrativeInternshipsPage() {
  const [searchParams] = useSearchParams()
  const initialStatus = searchParams.get('status') || ''
  const endingWithin = Number(searchParams.get('endingWithin') || 0)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState(initialStatus)
  const [termFilter, setTermFilter] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 15
  const [detailRow, setDetailRow] = useState<InternshipArchiveItem | null>(null)

  const query = useQuery({
    queryKey: ['sgk', 'administrative', 'internships-archive'],
    queryFn: () => fetchAdministrativeSgkRows<InternshipArchiveItem>(200),
  })

  const allRows = query.data ?? []

  const filteredRows = allRows.filter((row) => {
    const matchesSearch = matchesAdministrativeSgkSearch(row, search)

    const rowStatus = row.internshipStatus || row.status || ''
    const matchesStatus = !statusFilter || rowStatus === statusFilter
    const matchesTerm = !termFilter || (row.startDate?.startsWith(termFilter) ?? false)
    const matchesEndingWindow = matchesInternshipEndingWindow(
      rowStatus,
      row.endDate,
      endingWithin,
    )

    return matchesSearch && matchesStatus && matchesTerm && matchesEndingWindow
  })

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize))
  const paginatedRows = filteredRows.slice((page - 1) * pageSize, page * pageSize)

  const handleDownloadDoc = async (id: string, name?: string) => {
    try {
      const blob = await fetchSgkDocument(id)
      const safe = (name || 'ogrenci').replace(/\s+/g, '_')
      downloadBlob(blob, `SGK_Ise_Giris_${safe}.pdf`)
    } catch {
      // Handle download error
    }
  }

  return (
    <>
      <DocumentTitle title="Staj Arşivi" />
      <PageHeader
        title="Staj Arşivi"
        description="Bölümünüze ait tüm staj süreçleri ve sigorta kayıtlarının salt okunur arşivi."
        backHref="/admin-staff/dashboard"
        backLabel="Çalışma alanına dön"
      />

      <Panel>
        <DataToolbar
          search={{
            value: search,
            onChange: (val) => {
              setSearch(val)
              setPage(1)
            },
            placeholder: 'Öğrenci adı, numarası veya firma ara…',
          }}
          filters={
            <div className="flex flex-wrap items-center gap-2">
              <Select
                label="Durum"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value)
                  setPage(1)
                }}
                options={statusOptions}
              />
              <Select
                label="Dönem"
                value={termFilter}
                onChange={(e) => {
                  setTermFilter(e.target.value)
                  setPage(1)
                }}
                options={termOptions}
              />
            </div>
          }
        />

        {query.isLoading ? (
          <LoadingState label="Staj arşivi yükleniyor" />
        ) : query.isError ? (
          <ErrorState
            title="Arşiv yüklenemedi"
            message="Kayıtlar alınırken bir hata oluştu."
            onRetry={() => void query.refetch()}
          />
        ) : filteredRows.length === 0 ? (
          <EmptyState
            title="Kayıt bulunamadı"
            message={search || statusFilter || termFilter ? 'Arama ölçütlerine uygun arşiv kaydı bulunamadı.' : 'Henüz arşivlenmiş staj kaydı bulunmuyor.'}
          />
        ) : (
          <>
            <div className="mt-4 overflow-x-auto">
              <AdministrativeInternshipsTable
                rows={paginatedRows}
                onView={(row) => setDetailRow(row)}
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

      <AdministrativeInternshipDetailModal
        detailRow={detailRow}
        onClose={() => setDetailRow(null)}
        onDownloadDocument={(id, name) => void handleDownloadDoc(id, name)}
      />
    </>
  )
}
