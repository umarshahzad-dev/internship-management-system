import { ArrowRight } from 'lucide-react'
import type { ActiveInternshipSummary } from '../types'

interface StudentActiveInternshipCardProps {
  internship: ActiveInternshipSummary
  onOpen: (internshipId: string) => void
}

export function StudentActiveInternshipCard({
  internship,
  onOpen,
}: StudentActiveInternshipCardProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
            Aktif Staj Kaydı
          </span>
          <div className="flex items-center gap-2 mt-1">
            <h3 className="text-lg font-bold text-navy">{internship.companyName}</h3>
            {internship.companyIsVerified && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                Doğrulanmış Firma
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpen(internship.id)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-300 text-xs font-bold text-navy hover:bg-gray-50 transition"
        >
          Staj Detayı ve Günlükler
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 text-xs">
        <div>
          <span className="text-gray-400 font-medium">Başlangıç Tarihi:</span>
          <p className="font-bold text-gray-800 mt-0.5">
            {new Date(internship.startDate).toLocaleDateString('tr-TR')}
          </p>
        </div>
        <div>
          <span className="text-gray-400 font-medium">Bitiş Tarihi:</span>
          <p className="font-bold text-gray-800 mt-0.5">
            {new Date(internship.endDate).toLocaleDateString('tr-TR')}
          </p>
        </div>
        <div>
          <span className="text-gray-400 font-medium">Toplam İş Günü:</span>
          <p className="font-bold text-gray-800 mt-0.5">{internship.totalWorkingDays} Gün</p>
        </div>
        <div>
          <span className="text-gray-400 font-medium">İşveren Değerlendirmesi:</span>
          <p className="font-bold mt-0.5">
            {internship.employerEvaluationStatus === 'SUBMITTED' ? (
              <span className="text-emerald-700">Onaylandı</span>
            ) : internship.employerEvaluationStatus === 'EXPIRED' ? (
              <span className="text-rose-700">Süresi Doldu</span>
            ) : internship.employerEvaluationStatus === 'PENDING' ? (
              <span className="text-amber-700">Bekliyor</span>
            ) : (
              <span className="text-gray-400">-</span>
            )}
          </p>
        </div>
      </div>
    </div>
  )
}
