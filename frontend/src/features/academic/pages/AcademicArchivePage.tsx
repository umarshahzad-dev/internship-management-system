import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Archive, FileSpreadsheet, FolderArchive } from 'lucide-react'
import { Button, Panel } from '../../../components/ui'
import { AcademicArchiveDetailModal } from '../components/AcademicArchiveDetailModal'
import { AcademicArchiveFilters } from '../components/AcademicArchiveFilters'
import { AcademicArchiveTable } from '../components/AcademicArchiveTable'
import { buildArchiveFilterParams } from '../model/archive-filters'
import type { ArchiveResultFilter } from '../model/archive-filters'
import { fetchAcademicArchive } from '../api'
import type { AcademicArchiveItem, ArchiveResponse } from '../api'
import { useAcademicArchiveDownloads } from '../hooks/useAcademicArchiveDownloads'

export function AcademicArchivePage() {
  const [search, setSearch] = useState('')
  const [resultFilter, setResultFilter] = useState<ArchiveResultFilter>('ALL')
  const [termFilter, setTermFilter] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 15

  const [selectedDetail, setSelectedDetail] = useState<AcademicArchiveItem | null>(null)
  const downloads = useAcademicArchiveDownloads({ search, result: resultFilter, termId: termFilter })

  // Query archive list
  const { data, isLoading } = useQuery<ArchiveResponse>({
    queryKey: ['academic', 'archive', { search, resultFilter, termFilter, page }],
    queryFn: () =>
      fetchAcademicArchive({
        ...buildArchiveFilterParams({
          search,
          result: resultFilter,
          termId: termFilter,
        }),
        page,
        limit: pageSize,
      }),
  })

  const items = data?.items || []
  const total = data?.total || 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize))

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
            onClick={() => void downloads.exportExcel()}
            disabled={downloads.isExporting || total === 0}
            className="flex items-center gap-1.5 border-gray-300 text-xs text-navy hover:bg-gray-50"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            <span>Özet Rapor (Excel)</span>
          </Button>

          <Button
            variant="secondary"
            onClick={() => void downloads.exportBulkZip()}
            disabled={downloads.isExporting || total === 0}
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
          <AcademicArchiveTable
            items={items}
            onSelectDetail={setSelectedDetail}
            onDownloadDocument={(url, filename) => void downloads.downloadDocument(url, filename)}
          />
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
        onDownloadDocument={(url, filename) => void downloads.downloadDocument(url, filename)}
      />
    </div>
  )
}
