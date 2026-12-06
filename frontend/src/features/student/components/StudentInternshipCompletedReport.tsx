import { CheckCircle2 } from 'lucide-react'
import type { StudentInternshipDetail } from '../types'

interface StudentInternshipCompletedReportProps {
  internship: Pick<
    StudentInternshipDetail,
    'academicFinalizedAt' | 'academicNote' | 'employerEvaluation'
  >
}

export function StudentInternshipCompletedReport({
  internship,
}: StudentInternshipCompletedReportProps) {
  return (
    <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-6">
      <div className="border-b border-gray-100 pb-4">
        <h3 className="text-base font-bold text-navy">Staj Sonuç Raporu</h3>
        <p className="text-xs text-gray-500 mt-0.5">
          Stajınız akademik komisyon ve kurum yetkiliniz tarafından incelenmiş ve sonuçlandırılmıştır.
        </p>
      </div>

      <div className="flex items-center justify-between p-4 rounded-xl bg-emerald-50 border border-emerald-200">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="h-6 w-6 text-emerald-700" />
          <div>
            <p className="text-sm font-bold text-emerald-950">Komisyon Kararı: BAŞARILI (PASS)</p>
            {internship.academicFinalizedAt && (
              <p className="text-xs text-emerald-800 mt-0.5">
                Onay Tarihi: {new Date(internship.academicFinalizedAt).toLocaleDateString('tr-TR')}
              </p>
            )}
          </div>
        </div>
        {internship.academicNote && (
          <p className="text-xs text-emerald-900 font-medium italic">
            "{internship.academicNote}"
          </p>
        )}
      </div>

      {internship.employerEvaluation && (
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">
            İşveren Değerlendirme Notları
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {Object.entries(internship.employerEvaluation.grades || {}).map(([key, score]) => (
              <div key={key} className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                <span className="text-[11px] text-gray-500 font-medium capitalize">
                  {key.replace(/_/g, ' ')}
                </span>
                <p className="text-base font-bold text-navy mt-1">{score} / 100</p>
              </div>
            ))}
          </div>
          {internship.employerEvaluation.comments && (
            <div className="mt-3 p-3.5 rounded-xl bg-gray-50 border border-gray-100 text-xs text-gray-700">
              <span className="font-bold text-navy">İşveren Görüşü:</span>{' '}
              {internship.employerEvaluation.comments}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
