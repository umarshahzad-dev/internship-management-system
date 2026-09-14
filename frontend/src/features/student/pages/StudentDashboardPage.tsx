import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import {
  FileDown,
  PlusCircle,
  Megaphone,
  Calendar,
  Building2,
  Clock,
  ArrowRight,
  History,
} from 'lucide-react'
import { api } from '../../../lib/api'
import { DocumentTitle } from '../../../routes/pages'
import { PipelineTracker } from '../components/PipelineTracker'
import { DynamicActionBanner } from '../components/DynamicActionBanner'
import type { StudentDashboardData } from '../types'

export function StudentDashboardPage() {
  const navigate = useNavigate()

  const { data, isLoading } = useQuery<StudentDashboardData>({
    queryKey: ['student', 'dashboard'],
    queryFn: async () => {
      const res = await api.get<StudentDashboardData>('/student/dashboard')
      return res.data
    },
  })

  const active = data?.activeInternship
  const history = data?.history || []
  const announcements = data?.announcements || []
  const upcomingCalendar = data?.upcomingCalendar

  // Function to download Zorunlu Staj Belgesi
  const handleDownloadZorunluBelge = async () => {
    try {
      const response = await api.get('/student/documents/zorunlu-staj-belgesi', {
        responseType: 'blob',
      })
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', 'zorunlu-staj-belgesi.pdf')
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch {
      window.open('/api/v1/student/documents/zorunlu-staj-belgesi', '_blank')
    }
  }

  return (
    <div className="space-y-6">
      <DocumentTitle title="Öğrenci Paneli" />

      {/* Header & Persistent CTA */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-red">
            KTUN STAJ YÖNETİM SİSTEMİ
          </span>
          <h1 className="text-2xl font-bold text-navy mt-1">Öğrenci Paneli</h1>
          <p className="text-xs text-gray-500 mt-1">
            Staj süreçlerinizi, başvurularınızı ve resmî belgelerinizi buradan takip edebilirsiniz.
          </p>
        </div>

        {/* Persistent CTA: Zorunlu Staj Belgesi İndir */}
        <button
          type="button"
          id="download-zorunlu-belge-btn"
          onClick={handleDownloadZorunluBelge}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-navy text-white text-sm font-bold hover:bg-navy-light transition shadow-sm shrink-0"
        >
          <FileDown className="h-4 w-4 text-white" />
          Zorunlu Staj Belgesi İndir
        </button>
      </div>

      {isLoading ? (
        <div className="flex h-48 items-center justify-center rounded-2xl border border-gray-200 bg-white">
          <div className="flex items-center gap-3 text-sm text-gray-500">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-navy border-t-transparent" />
            Öğrenci staj bilgileri yükleniyor...
          </div>
        </div>
      ) : active ? (
        /* Active Internship View */
        <div className="space-y-6">
          {/* Dynamic Action Banner */}
          <DynamicActionBanner
            internshipId={active.id}
            nextAction={active.nextAction}
            revisionNote={active.revisionNote}
          />

          {/* Pipeline Tracker */}
          <PipelineTracker status={active.status} />

          {/* Active Internship Summary Card */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Aktif Staj Kaydı
                </span>
                <div className="flex items-center gap-2 mt-1">
                  <h3 className="text-lg font-bold text-navy">{active.companyName}</h3>
                  {active.companyIsVerified && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      Doğrulanmış Firma
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate(`/student/internships/${active.id}`)}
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
                  {new Date(active.startDate).toLocaleDateString('tr-TR')}
                </p>
              </div>
              <div>
                <span className="text-gray-400 font-medium">Bitiş Tarihi:</span>
                <p className="font-bold text-gray-800 mt-0.5">
                  {new Date(active.endDate).toLocaleDateString('tr-TR')}
                </p>
              </div>
              <div>
                <span className="text-gray-400 font-medium">Toplam İş Günü:</span>
                <p className="font-bold text-gray-800 mt-0.5">{active.totalWorkingDays} Gün</p>
              </div>
              <div>
                <span className="text-gray-400 font-medium">İşveren Değerlendirmesi:</span>
                <p className="font-bold mt-0.5">
                  {active.employerEvaluationStatus === 'SUBMITTED' ? (
                    <span className="text-emerald-700">Onaylandı</span>
                  ) : active.employerEvaluationStatus === 'EXPIRED' ? (
                    <span className="text-rose-700">Süresi Doldu</span>
                  ) : active.employerEvaluationStatus === 'PENDING' ? (
                    <span className="text-amber-700">Bekliyor</span>
                  ) : (
                    <span className="text-gray-400">-</span>
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Empty State: No active internship */
        <div className="flex flex-col items-center justify-center p-12 bg-white rounded-2xl border border-gray-200 shadow-sm text-center">
          <div className="h-16 w-16 rounded-full bg-navy/5 flex items-center justify-center text-navy mb-4">
            <Building2 className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-bold text-navy">Aktif Staj Kaydınız Bulunmuyor</h3>
          <p className="text-xs text-gray-500 max-w-md mt-1 mb-6">
            Yeni bir yaz stajı yapmak için başvuru sihirbazını başlatabilir veya önceden Zorunlu Staj Belgenizi indirebilirsiniz.
          </p>
          <button
            type="button"
            id="start-new-application-btn"
            onClick={() => navigate('/student/apply')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-navy text-white text-sm font-bold hover:bg-navy-light transition shadow-md"
          >
            <PlusCircle className="h-4 w-4" />
            Yeni Başvuru Başlat
          </button>
        </div>
      )}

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
                onClick={() => navigate('/student/calendar')}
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
                        onClick={() => navigate(`/student/internships/${h.id}`)}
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
    </div>
  )
}
