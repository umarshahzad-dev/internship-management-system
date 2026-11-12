import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { FileDown } from 'lucide-react'
import { Badge, Button, DataToolbar, EmptyState, ErrorState, LoadingState, Modal, PageHeader, Panel, Pagination, Select } from '../../../components/ui'
import { fetchAdministrativeSgkRows, fetchSgkDocument } from '../../sgk/api/sgk'
import { downloadBlob } from '../../../lib/download-blob'
import { DocumentTitle } from '../../../routes/pages'
import { AdministrativeInternshipStatusBadge } from '../components/AdministrativeInternshipStatusBadge'
import { AdministrativeInternshipsTable } from '../components/AdministrativeInternshipsTable'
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
    const q = search.trim().toLocaleLowerCase('tr-TR')
    const matchesSearch =
      !q ||
      (row.studentName?.toLocaleLowerCase('tr-TR').includes(q) ?? false) ||
      (row.studentNumber?.toLocaleLowerCase('tr-TR').includes(q) ?? false) ||
      (row.companyName?.toLocaleLowerCase('tr-TR').includes(q) ?? false)

    const rowStatus = row.internshipStatus || row.status || ''
    const matchesStatus = !statusFilter || rowStatus === statusFilter
    const matchesTerm = !termFilter || (row.startDate?.startsWith(termFilter) ?? false)
    const matchesEndingWindow = !endingWithin || (() => {
      if (rowStatus !== 'ONGOING' || !row.endDate) return false
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const deadline = new Date(today)
      deadline.setDate(deadline.getDate() + endingWithin)
      const end = new Date(row.endDate)
      end.setHours(0, 0, 0, 0)
      return end >= today && end <= deadline
    })()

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

      {/* Read-Only Detail Modal */}
      <Modal
        open={Boolean(detailRow)}
        title="Staj Detayı (Salt Okunur)"
        onClose={() => setDetailRow(null)}
        description="Staj sürecine ait kurumsal ve idari kayıt ayrıntıları."
      >
        {detailRow ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded border border-gray-100 bg-gray-50 p-2.5">
                <span className="font-semibold text-gray-500 block">Öğrenci Adı Soyadı</span>
                <span className="font-bold text-navy text-sm">{detailRow.studentName || '—'}</span>
              </div>
              <div className="rounded border border-gray-100 bg-gray-50 p-2.5">
                <span className="font-semibold text-gray-500 block">Öğrenci Numarası</span>
                <span className="tabular-nums font-semibold text-navy text-sm">{detailRow.studentNumber || '—'}</span>
              </div>
              <div className="rounded border border-gray-100 bg-gray-50 p-2.5">
                <span className="font-semibold text-gray-500 block">Staj Kurumu</span>
                <span className="font-semibold text-navy">{detailRow.companyName || '—'}</span>
              </div>
              <div className="rounded border border-gray-100 bg-gray-50 p-2.5">
                <span className="font-semibold text-gray-500 block">Staj Tarihleri</span>
                <span className="tabular-nums font-medium text-navy">
                  {detailRow.startDate ? `${detailRow.startDate} — ${detailRow.endDate}` : '—'}
                </span>
              </div>
              <div className="rounded border border-gray-100 bg-gray-50 p-2.5">
                <span className="font-semibold text-gray-500 block">Firma Vergi No</span>
                <span className="tabular-nums text-gray-700">{detailRow.taxNumber || '—'}</span>
              </div>
              <div className="rounded border border-gray-100 bg-gray-50 p-2.5">
                <span className="font-semibold text-gray-500 block">SGK Sicil No</span>
                <span className="tabular-nums text-gray-700">{detailRow.sgkNumber || '—'}</span>
              </div>
              <div className="rounded border border-gray-100 bg-gray-50 p-2.5">
                <span className="font-semibold text-gray-500 block">Staj Aşaması</span>
                <AdministrativeInternshipStatusBadge status={detailRow.internshipStatus} />
              </div>
              <div className="rounded border border-gray-100 bg-gray-50 p-2.5">
                <span className="font-semibold text-gray-500 block">SGK İşlem Durumu</span>
                <Badge variant={detailRow.status === 'ACTIVE' ? 'success' : 'warning'}>
                  {detailRow.status === 'ACTIVE' ? 'Aktif Sigortalı' : 'Bekliyor'}
                </Badge>
              </div>
            </div>

            {/* Document Link */}
            {detailRow.documentPath ? (
              <div className="rounded border border-blue-100 bg-blue-50/70 p-3 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-navy">SGK İşe Giriş Bildirgesi Mevcut</p>
                  <p className="text-gray-500">Sisteme yüklenmiş onaylı giriş belgesi.</p>
                </div>
                <Button
                  variant="outline"
                  className="text-xs"
                  onClick={() => void handleDownloadDoc(detailRow.id, detailRow.studentName)}
                >
                  <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Belgeyi İndir</span>
                </Button>
              </div>
            ) : (
              <p className="text-xs text-gray-500 italic">Bu kayıt için henüz SGK belgesi yüklenmemiş.</p>
            )}

            <div className="flex justify-end pt-2">
              <Button variant="secondary" onClick={() => setDetailRow(null)}>
                Kapat
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  )
}
