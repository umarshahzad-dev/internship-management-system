import { AlertTriangle, ChevronDown, ChevronUp, Paperclip } from 'lucide-react'
import type { ExpectedWorkingDay } from '../types'
import { getStudentDailyLogAttachmentUrl } from '../api/logbook'

interface StudentLogbookAccordionViewProps {
  days: ExpectedWorkingDay[]
  expandedLogs: Record<number, boolean>
  isReadOnly: boolean
  isOngoing: boolean
  isRevision: boolean
  onToggle: (index: number) => void
  onEditDay: (index: number) => void
}

export function StudentLogbookAccordionView({
  days,
  expandedLogs,
  isReadOnly,
  isOngoing,
  isRevision,
  onToggle,
  onEditDay,
}: StudentLogbookAccordionViewProps) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm space-y-3">
      <div className="flex items-center justify-between border-b pb-3">
        <div>
          <h3 className="text-sm font-bold text-navy">Günlük Staj Raporları Akordeonu</h3>
          <p className="text-xs text-gray-500">
            Tüm günlerin rapor ve ek belgelerini buradan inceleyebilirsiniz.
          </p>
        </div>
        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-navy/5 text-navy">
          Toplam {days.length} Kayıt
        </span>
      </div>

      <div className="space-y-2 mt-3">
        {days.map((day, idx) => {
          const isExpanded = Boolean(expandedLogs[idx])
          const preview =
            day.content.trim().length > 60
              ? `${day.content.trim().slice(0, 60)}...`
              : day.content.trim()
          const formattedDate = new Date(day.date).toLocaleDateString('tr-TR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
          })

          return (
            <div
              key={day.date}
              className="rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm transition hover:border-navy/40"
            >
              <button
                type="button"
                onClick={() => onToggle(idx)}
                className="w-full flex items-center justify-between p-3.5 text-left transition hover:bg-gray-50/80 gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`grid h-6 w-6 place-items-center rounded-full text-xs font-bold shrink-0 ${
                      day.isFilled
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-navy">
                        Gün {idx + 1} — {formattedDate}
                      </span>
                      {day.isRevisionFlagged && (
                        <span className="flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold bg-rose-100 text-rose-800">
                          <AlertTriangle className="h-2.5 w-2.5" />
                          Revizyon
                        </span>
                      )}
                      {(day.attachmentStorageKey || day.attachmentUrl) && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-50 text-[10px] font-semibold text-blue-700 border border-blue-200">
                          <Paperclip className="h-2.5 w-2.5" />
                          Ek
                        </span>
                      )}
                    </div>
                    {!isExpanded && (
                      <p className="text-xs text-gray-500 truncate mt-0.5 max-w-md">
                        {preview || (day.isFilled ? '(İçerik mevcut)' : '(Henüz doldurulmadı)')}
                      </p>
                    )}
                  </div>
                </div>

                <div className="shrink-0 text-gray-400">
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </div>
              </button>

              {isExpanded && (
                <div className="p-4 border-t border-gray-100 bg-gray-50/50 space-y-3">
                  <div className="rounded-lg bg-white p-3.5 border border-gray-200/80 text-xs text-gray-800 leading-relaxed whitespace-pre-wrap break-words font-sans">
                    {day.content || 'Bu gün için henüz bir açıklama girilmemiş.'}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {(day.attachmentStorageKey || day.attachmentUrl) ? (
                      <a
                        href={day.attachmentUrl || getStudentDailyLogAttachmentUrl(day.id)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-gray-300 text-xs font-semibold text-navy hover:bg-navy/5 transition shadow-sm"
                      >
                        <Paperclip className="h-3.5 w-3.5 text-navy" />
                        Ek Belgeyi Görüntüle / İndir
                      </a>
                    ) : (
                      <span className="text-xs text-gray-400">Ek belge yüklenmemiş.</span>
                    )}

                    {!isReadOnly && (isOngoing || (isRevision && day.isRevisionFlagged)) && (
                      <button
                        type="button"
                        onClick={() => onEditDay(idx)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy text-white text-xs font-semibold hover:bg-navy-light transition shadow-sm"
                      >
                        Bu Günü Düzenle
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
