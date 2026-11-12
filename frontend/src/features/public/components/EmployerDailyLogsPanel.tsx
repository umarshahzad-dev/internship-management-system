import { useState } from 'react'
import { ChevronDown, ChevronUp, Paperclip } from 'lucide-react'
import { ErrorState, LoadingState, Panel } from '../../../components/ui'
import { normalizeApiError } from '../../../lib/api'
import type { EmployerDailyLog } from '../api/employer'

interface EmployerDailyLogsPanelProps {
  logs: EmployerDailyLog[] | undefined
  isLoading: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
}

export function EmployerDailyLogsPanel({
  logs,
  isLoading,
  isError,
  error,
  onRetry,
}: EmployerDailyLogsPanelProps) {
  const [expandedLogs, setExpandedLogs] = useState<Record<number, boolean>>({ 0: true })

  const toggleLog = (index: number) => {
    setExpandedLogs((previous) => ({
      ...previous,
      [index]: !previous[index],
    }))
  }

  return (
    <Panel
      title={`Öğrenci Günlük Kayıtları (${logs?.length ?? 0} Gün)`}
      description="Öğrencinin her çalışma günü için sisteme işlediği iş ve teknik faaliyet raporları."
    >
      {isLoading ? (
        <LoadingState label="Günlük kayıtlar yükleniyor" />
      ) : isError ? (
        <ErrorState
          title="Günlük kayıtlar alınamadı"
          message={normalizeApiError(error).message}
          onRetry={onRetry}
        />
      ) : logs?.length ? (
        <div className="space-y-2 mt-4">
          {logs.map((log, index) => {
            const isExpanded = Boolean(expandedLogs[index])
            const preview =
              log.content.trim().length > 60
                ? `${log.content.trim().slice(0, 60)}...`
                : log.content.trim()
            const formattedDate = new Date(log.logDate).toLocaleDateString('tr-TR', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
            })

            return (
              <div
                key={log.logDate}
                className="rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm transition hover:border-navy/40"
              >
                <button
                  type="button"
                  onClick={() => toggleLog(index)}
                  className="w-full flex items-center justify-between p-3.5 text-left transition hover:bg-gray-50/80 gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-navy/10 text-navy text-xs font-bold shrink-0">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-navy">
                          Gün {index + 1} — {formattedDate}
                        </span>
                        {log.attachmentUrl && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-50 text-[10px] font-semibold text-blue-700 border border-blue-200">
                            <Paperclip className="h-2.5 w-2.5" />
                            Ek
                          </span>
                        )}
                      </div>
                      {!isExpanded && (
                        <p className="text-xs text-gray-500 truncate mt-0.5 max-w-md">
                          {preview || '(İçerik girilmemiş)'}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 text-gray-400">
                    {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </div>
                </button>

                {isExpanded && (
                  <div className="p-4 border-t border-gray-100 bg-gray-50/50 space-y-3">
                    <div className="rounded-lg bg-white p-3.5 border border-gray-200/80 text-xs text-gray-800 leading-relaxed whitespace-pre-wrap break-words font-sans">
                      {log.content || 'Bu gün için herhangi bir açıklama kaydedilmemiştir.'}
                    </div>
                    {log.attachmentUrl && (
                      <div className="flex items-center gap-2 pt-1">
                        <a
                          href={log.attachmentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-gray-300 text-xs font-semibold text-navy hover:bg-navy/5 transition shadow-sm"
                        >
                          <Paperclip className="h-3.5 w-3.5 text-navy" />
                          Ek Belgeyi Görüntüle / İndir
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        <p className="text-sm text-gray-500 py-6 text-center">
          Henüz kayıtlı günlük rapor bulunmamaktadır.
        </p>
      )}
    </Panel>
  )
}
