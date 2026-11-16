import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DocumentTitle } from '../../../routes/pages'
import {
  PageHeader,
  Panel,
  DataToolbar,
  Button,
  Pagination,
  EmptyState,
  ErrorState,
  LoadingState,
  Select,
} from '../../../components/ui'
import { AcademicStudentsTable } from '../components/AcademicStudentsTable'
import { AcademicStudentHistoryModal } from '../components/AcademicStudentHistoryModal'
import { useAcademicStudentHistoryDialog, useAcademicStudents } from '../hooks'

export function AcademicStudentsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filterStatus = searchParams.get('status') || ''
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 15

  const { isOpen: isHistoryOpen, historyQuery, openHistory, closeHistory } =
    useAcademicStudentHistoryDialog()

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

  const { data, isLoading, isError, refetch } = useAcademicStudents({
    search,
    status: filterStatus,
    page,
    limit: pageSize,
  })
  // Filter if status URL parameter exists (e.g. from KPI card "Aktif Stajlar")
  const filteredItems = (data?.items ?? []).filter((item) => {
    if (!filterStatus) return true
    return item.currentInternshipStatus === filterStatus
  })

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
              <AcademicStudentsTable
                students={filteredItems}
                onOpenHistory={openHistory}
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

      <AcademicStudentHistoryModal
        open={isHistoryOpen}
        isLoading={historyQuery.isLoading}
        history={historyQuery.data ?? undefined}
        onClose={closeHistory}
      />
    </>
  )
}
