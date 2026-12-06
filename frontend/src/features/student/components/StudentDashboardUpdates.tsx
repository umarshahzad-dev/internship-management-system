import { Calendar, Clock, History, Megaphone } from 'lucide-react'
import type {
  InternshipHistorySummary,
  StudentAnnouncement,
  UpcomingCalendar,
} from '../types'

interface StudentDashboardUpdatesProps {
  announcements: StudentAnnouncement[]
  upcomingCalendar: UpcomingCalendar | undefined
  history: InternshipHistorySummary[]
  onViewCalendar: () => void
  onViewInternship: (internshipId: string) => void
}

export function StudentDashboardUpdates({
  announcements,
  upcomingCalendar,
  history,
  onViewCalendar,
  onViewInternship,
}: StudentDashboardUpdatesProps) {
  return (
    <>
      {/* Two Column Grid: Announcements & Calendar Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Announcements Feed (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-navy" />
                <h3 className="text-sm font-bold text-navy uppercase tracking-wider">
                  Duyurular & Bilgilendirmeler
                </h3>
              </div>
              <span className="text-xs text-gray-400">Son Duyurular</span>
            </div>

            <div className="space-y-3">
              {announcements.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-6">
                  Güncel bir duyuru bulunmuyor.
                </p>
              ) : (
                announcements.map((a) => (
                  <div
                    key={a.id}
                    className="p-3.5 rounded-xl border border-gray-100 bg-gray-50/50 hover:bg-gray-50 transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-bold text-navy truncate">{a.title}</h4>
                      <span className="text-[10px] text-gray-400 shrink-0">
                        {new Date(a.createdAt).toLocaleDateString('tr-TR')}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 mt-1 line-clamp-2">{a.content}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Academic Calendar Summary (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-200 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-navy" />
                <h3 className="text-sm font-bold text-navy uppercase tracking-wider">
                  Takvim Özeti
                </h3>
              </div>
              <button
                type="button"
                onClick={onViewCalendar}
                className="text-xs text-navy font-semibold hover:underline"
              >
                Tümünü Gör
              </button>
            </div>

            {/* Active Application Window */}
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 mb-4">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                <Clock className="h-3.5 w-3.5 text-emerald-700" />
                {upcomingCalendar?.activeWindow ? (
                  <span>{upcomingCalendar.activeWindow.termName} — Başvuru Açık</span>
                ) : (
                  <span>Aktif Başvuru Dönemi</span>
                )}
              </div>
              {upcomingCalendar?.activeWindow ? (
                <p className="text-xs text-emerald-800 mt-1">
                  {new Date(upcomingCalendar.activeWindow.applicationStart).toLocaleDateString(
                    'tr-TR',
                  )}{' '}
                  –{' '}
                  {new Date(upcomingCalendar.activeWindow.applicationEnd).toLocaleDateString(
                    'tr-TR',
                  )}
                </p>
              ) : (
                <p className="text-xs text-emerald-700/80 mt-1">
                  Şu anda açık bir resmî başvuru penceresi bulunmuyor.
                </p>
              )}
            </div>

            {/* Next Holidays */}
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 block mb-2">
                Yaklaşan Resmî Tatiller
              </span>
              <div className="space-y-2">
                {(upcomingCalendar?.holidays || []).slice(0, 3).map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-gray-50 text-xs"
                  >
                    <span className="text-gray-800 font-medium">{h.name}</span>
                    <span className="text-gray-500 font-semibold">
                      {new Date(h.date).toLocaleDateString('tr-TR')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Past Internships History (if any) */}
      {history.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-3 mb-4">
            <History className="h-4 w-4 text-navy" />
            <h3 className="text-sm font-bold text-navy uppercase tracking-wider">
              Geçmiş Staj Kayıtları
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-gray-100 text-gray-400 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-2.5">Kurum Adı</th>
                  <th className="py-2.5">Tarih Aralığı</th>
                  <th className="py-2.5">Durum</th>
                  <th className="py-2.5">Sonuç</th>
                  <th className="py-2.5 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {history.map((h) => (
                  <tr key={h.id} className="hover:bg-gray-50/50">
                    <td className="py-3 font-semibold text-gray-900">{h.companyName}</td>
                    <td className="py-3 text-gray-600">
                      {new Date(h.startDate).toLocaleDateString('tr-TR')} –{' '}
                      {new Date(h.endDate).toLocaleDateString('tr-TR')}
                    </td>
                    <td className="py-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-700">
                        {h.status}
                      </span>
                    </td>
                    <td className="py-3">
                      {h.outcome === 'PASS' ? (
                        <span className="font-bold text-emerald-700">BAŞARILI</span>
                      ) : h.outcome === 'FAIL' ? (
                        <span className="font-bold text-rose-700">BAŞARISIZ</span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onViewInternship(h.id)}
                        className="text-navy font-bold hover:underline"
                      >
                        Görüntüle
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  )
}
