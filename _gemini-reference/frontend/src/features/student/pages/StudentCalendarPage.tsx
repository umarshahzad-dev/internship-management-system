import { useQuery } from '@tanstack/react-query'
import { Calendar, Clock, Sparkles } from 'lucide-react'
import { api } from '../../../lib/api'
import { DocumentTitle } from '../../../routes/pages'
import type { UpcomingCalendar } from '../types'

export function StudentCalendarPage() {
  const { data: calendar, isLoading } = useQuery<UpcomingCalendar>({
    queryKey: ['student', 'calendar'],
    queryFn: async () => {
      const res = await api.get<UpcomingCalendar>('/student/calendar')
      return res.data
    },
  })

  return (
    <div className="space-y-6">
      <DocumentTitle title="Akademik Takvim" />

      {/* Header */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-navy">Akademik Takvim ve Tatiller</h1>
        <p className="text-xs text-gray-500 mt-1">
          Bölümünüze ve üniversitenize ait staj başvuru pencereleri ve resmî tatil günleri listelenmektedir.
        </p>
      </div>

      {isLoading ? (
        <div className="flex h-48 items-center justify-center rounded-2xl border border-gray-200 bg-white">
          <div className="flex items-center gap-3 text-sm text-gray-500">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-navy border-t-transparent" />
            Takvim bilgileri yükleniyor...
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Staj Dönemleri ve Başvuru Pencereleri (7 cols) */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
              <Calendar className="h-4 w-4 text-navy" />
              <h3 className="text-sm font-bold text-navy uppercase tracking-wider">
                Staj Başvuru ve Uygulama Dönemleri
              </h3>
            </div>

            <div className="space-y-3">
              {calendar?.terms.length === 0 ? (
                <p className="text-xs text-gray-400 py-6 text-center">
                  Tanımlı staj dönemi bulunmuyor.
                </p>
              ) : (
                calendar?.terms.map((term) => {
                  const now = new Date()
                  const appStart = new Date(term.applicationStart)
                  const appEnd = new Date(term.applicationEnd)
                  const isActive = now >= appStart && now <= appEnd

                  return (
                    <div
                      key={term.id}
                      className={`p-4 rounded-xl border transition ${
                        isActive
                          ? 'border-emerald-300 bg-emerald-50/60 shadow-sm'
                          : 'border-gray-100 bg-gray-50/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-bold text-navy">{term.termName}</h4>
                        {isActive && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white shadow-sm">
                            <Sparkles className="h-3 w-3" />
                            Aktif Başvuru Penceresi
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3 text-xs text-gray-600">
                        <div>
                          <span className="font-semibold text-gray-500 block">Başvuru Penceresi:</span>
                          <p className="font-bold text-gray-900 mt-0.5">
                            {new Date(term.applicationStart).toLocaleDateString('tr-TR')} –{' '}
                            {new Date(term.applicationEnd).toLocaleDateString('tr-TR')}
                          </p>
                        </div>
                        <div>
                          <span className="font-semibold text-gray-500 block">Staj Yapılabilir Aralık:</span>
                          <p className="font-bold text-gray-900 mt-0.5">
                            {new Date(term.internshipStart).toLocaleDateString('tr-TR')} –{' '}
                            {new Date(term.internshipEnd).toLocaleDateString('tr-TR')}
                          </p>
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>

          {/* Resmî Tatiller (5 cols) */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
              <Clock className="h-4 w-4 text-navy" />
              <h3 className="text-sm font-bold text-navy uppercase tracking-wider">
                Resmî Tatil Günleri
              </h3>
            </div>

            <p className="text-xs text-gray-500">
              Bu tarihler iş günü hesabında staj gününden düşülür.
            </p>

            <div className="space-y-2 max-h-[460px] overflow-y-auto">
              {calendar?.holidays.length === 0 ? (
                <p className="text-xs text-gray-400 py-6 text-center">Tatil kaydı bulunmuyor.</p>
              ) : (
                calendar?.holidays.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-gray-50 border border-gray-100 text-xs"
                  >
                    <span className="font-semibold text-gray-800">{h.name}</span>
                    <span className="font-bold text-navy">
                      {new Date(h.date).toLocaleDateString('tr-TR', {
                        day: 'numeric',
                        month: 'long',
                        weekday: 'short',
                      })}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
