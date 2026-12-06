import { CheckCircle2, Download, Eye, FileSignature, FileText, XCircle } from 'lucide-react'
import type { AcademicArchiveItem } from '../api'

interface AcademicArchiveTableProps {
  items: AcademicArchiveItem[]
  onSelectDetail: (item: AcademicArchiveItem) => void
  onDownloadDocument: (url: string, filename: string) => void
}

export function AcademicArchiveTable({
  items,
  onSelectDetail,
  onDownloadDocument,
}: AcademicArchiveTableProps) {
  return (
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
                    onClick={() => onSelectDetail(item)}
                    title="Detayları Görüntüle"
                    className="rounded p-1 text-gray-500 hover:bg-gray-200 hover:text-navy transition"
                  >
                    <Eye className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      void onDownloadDocument(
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
                      void onDownloadDocument(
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
                      void onDownloadDocument(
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
  )
}
