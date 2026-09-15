import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import {
  History,
  Building2,
  Calendar,
} from 'lucide-react'
import { api } from '../../../lib/api'
import { DocumentTitle } from '../../../routes/pages'
import {
  PageHeader,
  Panel,
  DataToolbar,
  Table,
  Button,
  Badge,
  Modal,
  Pagination,
  EmptyState,
  ErrorState,
  LoadingState,
  Select,
} from '../../../components/ui'

interface StudentListItem {
  id: string
  studentNumber: string
  fullName: string
  classYear: string
  currentInternshipStatus: string | null
  lastInternshipAt: string | null
}

interface StudentHistoryResponse {
  student: {
    id: string
    fullName: string
    studentNumber: string
    email: string
  }
  internships: Array<{
    id: string
    companyName: string
    startDate: string
    endDate: string
    status: string
    academicFinalizedAt: string | null
    createdAt: string
  }>
}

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
    queryFn: async () => {
      const res = await api.get<{
        items: StudentListItem[]
        total: number
        page: number
        limit: number
      }>('/academic/students', {
        params: {
          search: search.trim() || undefined,
          status: filterStatus || undefined,
          page,
          limit: pageSize,
        },
      })
      return res.data
    },
  })

  // Query student history
  const historyQuery = useQuery({
    queryKey: ['academic', 'student-history', selectedStudentId],
    queryFn: async () => {
      if (!selectedStudentId) return null
      const res = await api.get<StudentHistoryResponse>(
        `/academic/students/${selectedStudentId}/history`,
      )
      return res.data
    },
    enabled: Boolean(selectedStudentId),
  })

  const statusBadge = (st: string | null) => {
    if (!st) return <span className="text-gray-400 text-xs">Staj Kaydı Yok</span>
    switch (st) {
      case 'PENDING_COMMISSION':
        return <Badge variant="warning">Onay Bekliyor</Badge>
      case 'APPROVED_PENDING_SGK':
        return <Badge variant="info">SGK Bekliyor</Badge>
      case 'ONGOING':
        return <Badge variant="success">Staj Devam Ediyor</Badge>
      case 'PENDING_EVALUATION':
      case 'EVALUATION':
        return <Badge variant="info">Değerlendirme Aşamasında</Badge>
      case 'COMPLETED':
        return <Badge variant="success">Tamamlandı</Badge>
      case 'REJECTED':
        return <Badge variant="danger">Reddedildi</Badge>
      case 'REVISION_REQUESTED':
        return <Badge variant="warning">Revizyon İstendi</Badge>
      default:
        return <Badge variant="neutral">{st}</Badge>
    }
  }

  // Filter if status URL parameter exists (e.g. from KPI card "Aktif Stajlar")
  const filteredItems = (data?.items ?? []).filter((item) => {
    if (!filterStatus) return true
    return item.currentInternshipStatus === filterStatus
  })

  const columns = [
    {
      key: 'studentNumber',
      header: 'ÖĞRENCİ NO',
      render: (row: StudentListItem) => (
        <span className="font-mono text-sm font-semibold text-navy">{row.studentNumber}</span>
      ),
    },
    {
      key: 'fullName',
      header: 'AD SOYAD',
      render: (row: StudentListItem) => (
        <span className="font-semibold text-gray-900">{row.fullName}</span>
      ),
    },
    {
      key: 'classYear',
      header: 'SINIF',
      render: (row: StudentListItem) => (
        <span className="text-xs text-gray-600">{row.classYear}</span>
      ),
    },
    {
      key: 'status',
      header: 'GÜNCEL STAJ DURUMU',
      render: (row: StudentListItem) => statusBadge(row.currentInternshipStatus),
    },
    {
      key: 'lastDate',
      header: 'SON İŞLEM',
      render: (row: StudentListItem) => (
        <span className="text-xs text-gray-500 tabular-nums">
          {row.lastInternshipAt ? new Date(row.lastInternshipAt).toLocaleDateString('tr-TR') : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'İŞLEMLER',
      render: (row: StudentListItem) => (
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

      {/* STUDENT HISTORY MODAL */}
      <Modal
        open={Boolean(selectedStudentId)}
        onClose={() => setSelectedStudentId(null)}
        title="Öğrenci Staj Geçmişi"
      >
        {historyQuery.isLoading ? (
          <LoadingState label="Staj geçmişi yükleniyor…" />
        ) : historyQuery.data ? (
          <div className="space-y-5">
            <div className="rounded-lg border bg-gray-50/70 p-4">
              <h3 className="text-sm font-bold text-navy">{historyQuery.data.student.fullName}</h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Öğrenci No: {historyQuery.data.student.studentNumber} · E-posta: {historyQuery.data.student.email}
              </p>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Tüm Staj Kayıtları ({historyQuery.data.internships.length})
              </h4>

              {historyQuery.data.internships.length === 0 ? (
                <EmptyState title="Kayıt Yok" message="Bu öğrenciye ait staj başvurusu bulunmamaktadır." />
              ) : (
                <div className="divide-y rounded-lg border border-gray-200 bg-white">
                  {historyQuery.data.internships.map((intern) => (
                    <div key={intern.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <Building2 className="h-4 w-4 text-navy" />
                          <span className="font-semibold text-sm text-navy">{intern.companyName}</span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1 flex items-center gap-2">
                          <Calendar className="h-3.5 w-3.5" />
                          <span>{intern.startDate} &rarr; {intern.endDate}</span>
                          {intern.academicFinalizedAt && (
                            <span className="text-emerald-700 font-medium">
                              (Sonuç: {new Date(intern.academicFinalizedAt).toLocaleDateString('tr-TR')})
                            </span>
                          )}
                        </p>
                      </div>

                      <div>{statusBadge(intern.status)}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  )
}
