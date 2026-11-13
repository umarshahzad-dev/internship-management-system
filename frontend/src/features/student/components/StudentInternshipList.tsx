import type { Dispatch, SetStateAction } from 'react'
import { ChevronLeft, ChevronRight, Eye } from 'lucide-react'
import type { StudentInternshipListItem } from '../types'
import { getInternshipListStatusPresentation } from '../model/internship-list-presentation'

interface StudentInternshipListProps {
  internships: StudentInternshipListItem[]
  total: number
  page: number
  totalPages: number
  limit: number
  onPageChange: Dispatch<SetStateAction<number>>
  onOpenInternship: (id: string) => void
}

export function StudentInternshipList({
  internships,
  total,
  page,
  totalPages,
  limit,
  onPageChange,
  onOpenInternship,
}: StudentInternshipListProps) {
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-gray-50/70 border-b border-gray-200 text-gray-500 font-bold uppercase tracking-wider">
            <tr>
              <th className="py-3.5 px-6">Kurum / Firma</th>
              <th className="py-3.5 px-6">Tarih Aralığı</th>
              <th className="py-3.5 px-6">Durum</th>
              <th className="py-3.5 px-6">Sonuç</th>
              <th className="py-3.5 px-6 text-right">İşlemler</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {internships.map((item) => {
              const statusPresentation = getInternshipListStatusPresentation(item.status)
              return (
                <tr
                  key={item.id}
                  onClick={() => onOpenInternship(item.id)}
                  className="hover:bg-gray-50/70 cursor-pointer transition"
                >
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-navy text-sm">
                        {item.company?.name || item.companyName || 'Belirtilmedi'}
                      </p>
                      {item.company?.isVerified && (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-100 text-emerald-800">
                          Doğrulanmış
                        </span>
                      )}
                    </div>
                    <p className="text-gray-400 text-[11px] mt-0.5">{item.company?.city}</p>
                  </td>

                  <td className="py-4 px-6 text-gray-700">
                    {new Date(item.startDate).toLocaleDateString('tr-TR')} –{' '}
                    {new Date(item.endDate).toLocaleDateString('tr-TR')}
                  </td>

                  <td className="py-4 px-6">
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold ${statusPresentation.badgeClassName}`}
                    >
                      {item.status}
                    </span>
                  </td>

                  <td className="py-4 px-6">
                    <span className={statusPresentation.resultClassName}>
                      {statusPresentation.resultLabel}
                    </span>
                  </td>

                  <td className="py-4 px-6 text-right">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation()
                        onOpenInternship(item.id)
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-navy hover:bg-white transition"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Görüntüle
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
          <span className="text-xs text-gray-500">
            Toplam {total} kayıttan {(page - 1) * limit + 1} -{' '}
            {Math.min(page * limit, total)} arası gösteriliyor
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => onPageChange((currentPage) => Math.max(currentPage - 1, 1))}
              className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs font-semibold text-gray-700 px-2">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => onPageChange((currentPage) => Math.min(currentPage + 1, totalPages))}
              className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
