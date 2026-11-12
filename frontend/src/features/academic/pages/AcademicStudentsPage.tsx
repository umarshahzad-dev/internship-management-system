import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { History } from 'lucide-react'
import { DocumentTitle } from '../../../routes/pages'
import {
  fetchAcademicStudentHistory,
  fetchAcademicStudents,
} from '../api/students'
import type { AcademicStudentListItem } from '../api/students'
import {
  PageHeader,
  Panel,
  DataToolbar,
  Table,
  Button,
  Pagination,
  EmptyState,
  ErrorState,
  LoadingState,
  Select,
} from '../../../components/ui'
import { AcademicInternshipStatusBadge } from '../components/AcademicInternshipStatusBadge'
import { AcademicStudentHistoryModal } from '../components/AcademicStudentHistoryModal'

export function AcademicStudentsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filterStatus = searchParams.get('status') || ''
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 15

  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null)

  const setFilterStatus = (status: string) => {
    const next = new URLSearchParams(searchParams)
    if (status) next.set('status', status)
    else next.delete('status')
    setSearchParams(next)
    setPage(1)
  }

  const clearFilters = () => {
    setSearch('')
    const next = new URLSearchParams(searchParams)
    next.delete('status')
    setSearchParams(next)
    setPage(1)
  }

  // Query roster
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['academic', 'students', search, page, filterStatus],
    queryFn: () => fetchAcademicStudents(search, filterStatus, page, pageSize),
  })

  // Query student history
  const historyQuery = useQuery({
    queryKey: ['academic', 'student-history', selectedStudentId],
    queryFn: () => selectedStudentId ? fetchAcademicStudentHistory(selectedStudentId) : null,
    enabled: Boolean(selectedStudentId),
  })

  // Filter if status URL parameter exists (e.g. from KPI card "Aktif Stajlar")
  const filteredItems = (data?.items ?? []).filter((item) => {
    if (!filterStatus) return true
    return item.currentInternshipStatus === filterStatus
  })

  const columns = [
    {
      key: 'studentNumber',
      header: 'ÖĞRENCİ NO',
      render: (row: AcademicStudentListItem) => (
        <span className="font-mono text-sm font-semibold text-navy">{row.studentNumber}</span>
      ),
    },
    {
      key: 'fullName',
      header: 'AD SOYAD',
      render: (row: AcademicStudentListItem) => (
        <span className="font-semibold text-gray-900">{row.fullName}</span>
      ),
    },
    {
      key: 'classYear',
      header: 'SINIF',
      render: (row: AcademicStudentListItem) => (
        <span className="text-xs text-gray-600">{row.classYear}</span>
      ),
    },
    {
      key: 'status',
      header: 'GÜNCEL STAJ DURUMU',
      render: (row: AcademicStudentListItem) => (
        <AcademicInternshipStatusBadge status={row.currentInternshipStatus} />
      ),
    },
    {
      key: 'lastDate',
      header: 'SON İŞLEM',
      render: (row: AcademicStudentListItem) => (
        <span className="text-xs text-gray-500 tabular-nums">
          {row.lastInternshipAt ? new Date(row.lastInternshipAt).toLocaleDateString('tr-TR') : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'İŞLEMLER',
      render: (row: AcademicStudentListItem) => (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setSelectedStudentId(row.id)}
            className="flex items-center gap-1 text-xs"
          >
            <History className="h-3.5 w-3.5" />
            <span>Staj Geçmişi</span>
          </Button>
          <Link to={`/academic/students/${row.id}/file`} className="inline-flex items-center gap-1 rounded border border-navy/20 px-2 py-1 text-xs font-semibold text-navy hover:bg-navy/5">Öğrenci Dosyası</Link>
        </div>
      ),
    },
  ]

  const totalPages = data ? Math.max(1, Math.ceil(data.total / pageSize)) : 1

  return (
    <>
      <DocumentTitle title="Bölüm Öğrenci Listesi" />
      <div className="space-y-6">
        <PageHeader
          title="Bölüm Öğrencileri ve Staj Durumları"
          description="Bölümünüze kayıtlı öğrencileri ve yürüttükleri stajların güncel süreçlerini listeleyin."
          backHref="/academic/dashboard"
          backLabel="Çalışma alanına dön"
        />

        <Panel>
          <div className="mt-2 flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1">
              <DataToolbar
                search={{
                  value: search,
                  onChange: (val) => {
                    setSearch(val)
                    setPage(1)
                  },
                  placeholder: 'Öğrenci numarası veya ad soyad ara…',
                }}
              />
            </div>
            <div className="w-full sm:w-60">
              <Select
                label="Staj Durumu"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                options={[
                  { value: '', label: 'Tüm Durumlar' },
                  { value: 'DRAFT', label: 'Taslak' },
                  { value: 'SUBMITTED', label: 'Başvuru Yapıldı' },
                  { value: 'APPROVED_PENDING_SGK', label: 'Komisyon Onayladı' },
                  { value: 'SGK_ENTRY_COMPLETED', label: 'SGK Girişi Yapıldı' },
                  { value: 'ONGOING', label: 'Staj Devam Ediyor' },
                  { value: 'PENDING_EVALUATION', label: 'Değerlendirme Bekliyor' },
                  { value: 'COMPLETED', label: 'Tamamlandı' },
                  { value: 'REJECTED', label: 'Reddedildi' },
                  { value: 'CANCELLED', label: 'İptal Edildi' },
                ]}
              />
            </div>
            {filterStatus && (
              <Button variant="outline" onClick={clearFilters} className="text-xs">
                Filtreyi Temizle
              </Button>
            )}
          </div>

          {isLoading ? (
            <LoadingState label="Öğrenci listesi yükleniyor…" />
          ) : isError ? (
            <ErrorState
              title="Öğrenci listesi alınamadı"
              message="Veriler yüklenirken bir hata meydana geldi."
              onRetry={() => void refetch()}
            />
          ) : filteredItems.length === 0 ? (
            <EmptyState
              title="Öğrenci bulunamadı"
              message="Arama veya filtre kriterlerine uygun öğrenci kaydı yok."
            />
          ) : (
            <div className="mt-4 space-y-4">
              <Table columns={columns} data={filteredItems} />
              <Pagination
                page={page}
                totalPages={totalPages}
                onPageChange={setPage}
              />
            </div>
          )}
        </Panel>
      </div>

      <AcademicStudentHistoryModal
        open={Boolean(selectedStudentId)}
        isLoading={historyQuery.isLoading}
        history={historyQuery.data ?? undefined}
        onClose={() => setSelectedStudentId(null)}
      />
    </>
  )
}
