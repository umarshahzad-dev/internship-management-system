import { ChevronDown, ChevronUp, Paperclip } from 'lucide-react'
import { Badge, Panel } from '../../../components/ui'
import type { EvaluationDetail } from '../api/evaluations'

interface DailyLogAccordionProps {
  logs: EvaluationDetail['logs']
  expandedLogs: Record<number, boolean>
  onToggle: (index: number) => void
}

export function DailyLogAccordion({ logs, expandedLogs, onToggle }: DailyLogAccordionProps) {
  return (
    <Panel
      title={`Günlük Staj Defteri Kayıtları (${logs.length} Gün)`}
      description="Öğrencinin her çalışma günü için sisteme işlediği iş ve teknik faaliyet raporları."
    >
      <div className="max-h-[650px] overflow-y-auto space-y-2 pr-1 mt-3">
        {logs.length === 0 ? (
          <p className="text-xs text-gray-500 p-2">Henüz günlük girilmemiş.</p>
        ) : (
          logs.map((log, index) => {
            const isExpanded = Boolean(expandedLogs[index])
            const preview =
              log.content.trim().length > 60
                ? `${log.content.trim().slice(0, 60)}...`
                : log.content.trim()
            const formattedDate = new Date(log.date).toLocaleDateString('tr-TR', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
            })

            return (
              <div
                key={log.id}
                className="rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm transition hover:border-navy/40"
              >
                <button
                  type="button"
                  onClick={() => onToggle(index)}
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
                        {log.revisionRequested && <Badge variant="warning">Revizyon İstendi</Badge>}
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
                      {log.content || 'Bu gün için henüz bir açıklama girilmemiş.'}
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
          })
        )}
      </div>
    </Panel>
  )
}
