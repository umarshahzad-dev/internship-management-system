import { Search } from 'lucide-react'
import { Panel } from '../../../components/ui'

type ArchiveResultFilter = 'ALL' | 'PASS' | 'FAIL'

interface AcademicArchiveFiltersProps {
  search: string
  resultFilter: ArchiveResultFilter
  termFilter: string
  onSearchChange: (value: string) => void
  onResultChange: (value: ArchiveResultFilter) => void
  onTermChange: (value: string) => void
}

export function AcademicArchiveFilters({
  search,
  resultFilter,
  termFilter,
  onSearchChange,
  onResultChange,
  onTermChange,
}: AcademicArchiveFiltersProps) {
  return (
    <Panel className="p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
        <div className="sm:col-span-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Öğrenci adı, numarası veya firma adı ile ara..."
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white pl-9 pr-3 py-2 text-xs focus:border-navy focus:outline-none focus:ring-1 focus:ring-navy"
            />
          </div>
        </div>

        <div className="sm:col-span-3">
          <select
            value={resultFilter}
            onChange={(event) => onResultChange(event.target.value as ArchiveResultFilter)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs focus:border-navy focus:outline-none focus:ring-1 focus:ring-navy"
          >
            <option value="ALL">Tüm Sonuçlar</option>
            <option value="PASS">Yalnızca Başarılı (Geçti)</option>
            <option value="FAIL">Yalnızca Başarısız (Kaldı)</option>
          </select>
        </div>

        <div className="sm:col-span-3">
          <input
            type="text"
            placeholder="Yıl / Dönem (örn. 2025)"
            value={termFilter}
            onChange={(event) => onTermChange(event.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs focus:border-navy focus:outline-none focus:ring-1 focus:ring-navy"
          />
        </div>
      </div>
    </Panel>
  )
}
