import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Archive,
  FileSpreadsheet,
  Download,
  FileText,
  FileSignature,
  CheckCircle2,
  XCircle,
  FolderArchive,
  Eye,
} from 'lucide-react'
import { useToast, Button, Panel } from '../../../components/ui'
import { downloadBlob } from '../../../lib/download-blob'
import { AcademicArchiveDetailModal } from '../components/AcademicArchiveDetailModal'
import { AcademicArchiveFilters } from '../components/AcademicArchiveFilters'
import {
  downloadArchiveDocument,
  exportAcademicArchiveExcel,
  exportAcademicArchiveZip,
  fetchAcademicArchive,
} from '../api'
import type { AcademicArchiveItem, ArchiveResponse } from '../api'

export function AcademicArchivePage() {
  const { addToast } = useToast()
  const [search, setSearch] = useState('')
  const [resultFilter, setResultFilter] = useState<'ALL' | 'PASS' | 'FAIL'>('ALL')
  const [termFilter, setTermFilter] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 15

  const [selectedDetail, setSelectedDetail] = useState<AcademicArchiveItem | null>(null)
  const [isExporting, setIsExporting] = useState(false)

  // Query archive list
  const { data, isLoading } = useQuery<ArchiveResponse>({
    queryKey: ['academic', 'archive', { search, resultFilter, termFilter, page }],
    queryFn: () => fetchAcademicArchive({
      search: search.trim() || undefined,
      result: resultFilter === 'ALL' ? undefined : resultFilter,
      termId: termFilter.trim() || undefined,
      page,
      limit: pageSize,
    }),
  })

  const items = data?.items || []
  const total = data?.total || 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  // Download individual doc
  const handleDownloadDoc = async (url: string, filename: string) => {
    try {
      const data = await downloadArchiveDocument(url)
      downloadBlob(data, filename)
    } catch {
      addToast({ variant: 'error', title: 'Belge indirilemedi.' })
    }
  }

  // Export Excel
  const handleExportExcel = async () => {
    try {
      setIsExporting(true)
      const data = await exportAcademicArchiveExcel({
        search: search.trim() || undefined,
        result: resultFilter === 'ALL' ? undefined : resultFilter,
        termId: termFilter.trim() || undefined,
      })
      downloadBlob(data, `staj-arsivi-${new Date().toISOString().slice(0, 10)}.xlsx`)
      addToast({ variant: 'success', title: 'Özet rapor başarıyla indirildi.' })
    } catch {
      addToast({ variant: 'error', title: 'Excel raporu oluşturulamadı.' })
    } finally {
      setIsExporting(false)
    }
  }

  // Export Bulk ZIP
  const handleExportBulkZip = async () => {
    try {
      setIsExporting(true)
      const data = await exportAcademicArchiveZip({
        search: search.trim() || undefined,
        result: resultFilter === 'ALL' ? undefined : resultFilter,
        termId: termFilter.trim() || undefined,
      })
      downloadBlob(data, `toplu-staj-arsivi-${new Date().toISOString().slice(0, 10)}.zip`)
      addToast({ variant: 'success', title: 'Toplu arşiv dosyası başarıyla indirildi.' })
    } catch {
      addToast({ variant: 'error', title: 'Toplu arşiv dosyası oluşturulamadı.' })
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="space-y-6 pb-12">
      {/* HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-navy/10 text-navy">
              <Archive className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-navy sm:text-2xl">
                Staj Arşivi
              </h1>
              <p className="text-xs text-gray-500 sm:text-sm">
                Bölümünüzde kesinleştirilmiş ve tamamlanmış staj kayıtları
              </p>
            </div>
          </div>
        </div>

        {/* BULK EXPORT ACTIONS */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={handleExportExcel}
            disabled={isExporting || total === 0}
            className="flex items-center gap-1.5 border-gray-300 text-xs text-navy hover:bg-gray-50"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            <span>Özet Rapor (Excel)</span>
          </Button>

          <Button
            variant="secondary"
            onClick={handleExportBulkZip}
            disabled={isExporting || total === 0}
            className="flex items-center gap-1.5 text-xs text-navy"
          >
            <FolderArchive className="h-4 w-4 text-navy" />
            <span>Toplu Arşiv İndir (ZIP)</span>
          </Button>
        </div>
      </div>

      <AcademicArchiveFilters
        search={search}
        resultFilter={resultFilter}
        termFilter={termFilter}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        onResultChange={(value) => {
          setResultFilter(value)
          setPage(1)
        }}
        onTermChange={(value) => {
          setTermFilter(value)
          setPage(1)
        }}
      />

      {/* ARCHIVE TABLE */}
      <Panel className="overflow-hidden p-0">
        {isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="flex items-center gap-3 text-sm text-gray-500">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-navy border-t-transparent" />
              Arşiv kayıtları yükleniyor...
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 text-center">
            <Archive className="mx-auto h-12 w-12 text-gray-300" />
            <h3 className="mt-3 text-sm font-semibold text-gray-900">Arşiv Kaydı Bulunamadı</h3>
            <p className="mt-1 text-xs text-gray-500">
              Arama kriterlerinize uyan kesinleşmiş bir staj kaydı bulunmuyor.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-gray-200 bg-gray-50/80 font-semibold text-gray-600">
                <tr>
                  <th className="px-4 py-3">Öğrenci</th>
                  <th className="px-4 py-3">Firma</th>
                  <th className="px-4 py-3">Staj Tarihleri</th>
                  <th className="px-4 py-3">Sonuç</th>
                  <th className="px-4 py-3">Kesinleştirilme</th>
                  <th className="px-4 py-3 text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50/60 transition">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-navy">{item.studentName}</div>
                      <div className="text-[11px] text-gray-500">{item.studentNumber || '—'}</div>
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-700">
                      <div className="max-w-[180px] truncate" title={item.companyName}>
                        {item.companyName}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      <div>{item.startDate}</div>
                      <div className="text-[11px] text-gray-400">bitiş: {item.endDate}</div>
                    </td>
                    <td className="px-4 py-3">
                      {item.result === 'PASS' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                          <CheckCircle2 className="h-3 w-3" />
                          Başarılı (Geçti)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-800">
                          <XCircle className="h-3 w-3" />
                          Başarısız (Kaldı)
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {item.finalizedAt ? (
                        new Date(item.finalizedAt).toLocaleDateString('tr-TR', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedDetail(item)}
                          title="Detayları Görüntüle"
                          className="rounded p-1 text-gray-500 hover:bg-gray-200 hover:text-navy transition"
                        >
                          <Eye className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            void handleDownloadDoc(
                              `/internships/${item.id}/staj-defteri`,
                              `staj-defteri-${item.studentNumber || 'ogrenci'}.pdf`,
                            )
                          }
                          title="Staj Defteri PDF İndir"
                          className="rounded p-1 text-navy hover:bg-blue-50 transition"
                        >
                          <FileText className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            void handleDownloadDoc(
                              `/internships/${item.id}/sicil-fisi`,
                              `sicil-fisi-${item.studentNumber || 'ogrenci'}.pdf`,
                            )
                          }
                          title="Sicil Fişi PDF İndir"
                          className="rounded p-1 text-purple-700 hover:bg-purple-50 transition"
                        >
                          <FileSignature className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            void handleDownloadDoc(
                              `/academic/archive/${item.id}/export-zip`,
                              `staj-arsiv-${item.studentNumber || 'ogrenci'}.zip`,
                            )
                          }
                          title="Tüm Belgeleri ZIP Olarak İndir"
                          className="rounded p-1 text-emerald-700 hover:bg-emerald-50 transition"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* PAGINATION */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-gray-100 px-4 py-3 text-xs text-gray-500">
            <div>
              Toplam <span className="font-semibold">{total}</span> kayıt arasından{' '}
              <span className="font-semibold">{(page - 1) * pageSize + 1}</span> -{' '}
              <span className="font-semibold">{Math.min(page * pageSize, total)}</span> arası
              gösteriliyor
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="px-2.5 py-1 text-xs"
              >
                Önceki
              </Button>
              <span className="px-2 font-medium text-gray-700">
                {page} / {totalPages}
              </span>
              <Button
                variant="outline"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="px-2.5 py-1 text-xs"
              >
                Sonraki
              </Button>
            </div>
          </div>
        )}
      </Panel>

      <AcademicArchiveDetailModal
        item={selectedDetail}
        onClose={() => setSelectedDetail(null)}
        onDownloadDocument={(url, filename) => void handleDownloadDoc(url, filename)}
      />
    </div>
  )
}
