import { Archive, Download } from 'lucide-react'
import { Button } from '../../../components/ui'
import type { HistoricalTerm } from '../api'

interface AdminHistoricalReportsTableProps {
  terms: HistoricalTerm[]
  onDownload: (termId: string, name: string) => void
}

export function AdminHistoricalReportsTable({ terms, onDownload }: AdminHistoricalReportsTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-gray-200 text-[11px] uppercase tracking-wide text-gray-500">
          <tr>
            <th className="py-2.5">DÖNEM ADI</th>
            <th className="py-2.5 text-right">TOPLAM BAŞVURU</th>
            <th className="py-2.5 text-right">ARŞİV TARİHİ</th>
            <th className="py-2.5 text-right">İŞLEM</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {terms.map((term) => (
            <tr key={term.id} className="hover:bg-gray-50/50">
              <td className="py-3 font-medium text-gray-800 flex items-center gap-2">
                <Archive className="h-4 w-4 text-gray-400" />
                {term.name}
              </td>
              <td className="py-3 text-right tabular-nums font-bold text-navy">
                {term.totalApplications}
              </td>
              <td className="py-3 text-right text-xs text-gray-500">
                {new Date(term.archivedAt).toLocaleDateString('tr-TR')}
              </td>
              <td className="py-3 text-right">
                <Button
                  variant="outline"
                  className="text-xs px-3 py-1.5"
                  onClick={() => onDownload(term.id, term.name)}
                >
                  <Download className="mr-1.5 h-3.5 w-3.5" />
                  Excel İndir
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
