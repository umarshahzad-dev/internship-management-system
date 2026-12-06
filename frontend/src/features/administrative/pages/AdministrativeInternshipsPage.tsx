import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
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
import { DocumentTitle } from '../../../components/ui'
import { AdministrativeInternshipDetailModal } from '../components/AdministrativeInternshipDetailModal'
import { AdministrativeInternshipsTable } from '../components/AdministrativeInternshipsTable'
import { filterAdministrativeInternshipArchive } from '../model/internship-archive-filter'
import type { InternshipArchiveItem } from '../components/AdministrativeInternshipsTable'
import {
  useAdministrativeInternshipArchive,
  useAdministrativeInternshipArchiveActions,
} from '../hooks'

const statusOptions = [
  { value: '', label: 'Tüm Durumlar' },
  { value: 'APPROVED_PENDING_SGK', label: 'SGK Giriş Onayı Bekleyen' },
  { value: 'ONGOING', label: 'Aktif Devam Eden Staj' },
  { value: 'PENDING_EVALUATION', label: 'İşveren Değerlendirmesi Bekleyen' },
  { value: 'EVALUATION', label: 'Akademik Değerlendirme' },
  { value: 'REVISION_REQUESTED', label: 'Düzeltme Talep Edilen' },
  { value: 'GRADED', label: 'Notlandırıldı' },
  { value: 'COMPLETED', label: 'Tamamlandı / Arşivlendi' },
  { value: 'REJECTED', label: 'Reddedildi / Başarısız' },
  { value: 'WITHDRAWN', label: 'Geri Çekildi' },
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
  const { detailRow, openDetails, closeDetails, downloadDocument } =
    useAdministrativeInternshipArchiveActions()

  const query = useAdministrativeInternshipArchive<InternshipArchiveItem>()

  const allRows = query.data ?? []

  const filteredRows = filterAdministrativeInternshipArchive(allRows, {
    search,
    status: statusFilter,
    term: termFilter,
    endingWithin,
  })

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize))
  const paginatedRows = filteredRows.slice((page - 1) * pageSize, page * pageSize)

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
                onView={openDetails}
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
        onClose={closeDetails}
        onDownloadDocument={(id, name) => void downloadDocument(id, name)}
      />
    </>
  )
}
