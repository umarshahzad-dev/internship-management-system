import {
  Button,
  ErrorState,
  Input,
  LoadingState,
  Panel,
  Textarea,
} from '../../../components/ui'
import type { DailyLog } from '../internship.types'
import type { DailyLogDay } from '../model/daily-logs'

interface DailyLogPanelProps {
  description: string
  restricted: boolean
  isLoading: boolean
  isError: boolean
  onRetry: () => void
  days: DailyLogDay[]
  activeDay?: DailyLogDay
  canEdit: boolean
  editingLogId: string | null
  logDate: string
  content: string
  isSaving: boolean
  onSelectDate: (date: string) => void
  onEdit: (entry: DailyLog) => void
  onLogDateChange: (date: string) => void
  onContentChange: (content: string) => void
  onSubmit: () => void
  onCancel: () => void
}

export function DailyLogPanel({
  description,
  restricted,
  isLoading,
  isError,
  onRetry,
  days,
  activeDay,
  canEdit,
  editingLogId,
  logDate,
  content,
  isSaving,
  onSelectDate,
  onEdit,
  onLogDateChange,
  onContentChange,
  onSubmit,
  onCancel,
}: DailyLogPanelProps) {
  return (
    <Panel title="Günlük kayıtlar" description={description}>
      {restricted ? (
        <p
          className="rounded border border-gray-200 bg-gray-50 p-4 text-sm text-gray-600"
          role="status"
        >
          Günlük kayıtları değerlendirme aşaması başladığında
          görüntülenebilir.
        </p>
      ) : isLoading ? (
        <LoadingState label="Günlük kayıtlar yükleniyor" />
      ) : isError ? (
        <ErrorState
          title="Günlük kayıtlar alınamadı"
          message="Kayıtlar yüklenirken bir sorun oluştu."
          onRetry={onRetry}
        />
      ) : days.length === 0 ? (
        <div className="rounded border border-dashed border-gray-300 p-4 text-sm text-gray-500">
          Henüz günlük kayıt eklenmedi.
        </div>
      ) : (
        <>
          <div
            className="flex flex-wrap gap-2"
            aria-label="Günlük kayıt tarihleri"
          >
            {days.map((day) => (
              <button
                key={day.date}
                type="button"
                aria-pressed={activeDay?.date === day.date}
                className={`rounded border px-3 py-2 text-sm font-semibold transition ${
                  activeDay?.date === day.date
                    ? 'border-navy bg-navy text-white'
                    : 'border-gray-200 text-navy hover:border-red'
                }`}
                onClick={() => onSelectDate(day.date)}
              >
                {day.date}
              </button>
            ))}
          </div>

          {activeDay ? (
            <div className="mt-4 rounded border border-gray-200 bg-gray-50 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-gray-500">
                {activeDay.date}
              </p>
              {activeDay.entries.map((entry) => (
                <div
                  key={entry.id}
                  className="mt-3 border-b border-gray-200 pb-3 last:border-0 last:pb-0"
                >
                  <p className="whitespace-pre-wrap text-sm leading-6 text-gray-700">
                    {entry.content}
                  </p>
                  {canEdit ? (
                    <button
                      type="button"
                      className="mt-2 text-sm font-semibold text-navy underline hover:text-red"
                      onClick={() => onEdit(entry)}
                    >
                      Düzenle
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}

          {canEdit ? (
            <div className="mt-5 border-t border-gray-200 pt-5">
              <p className="text-sm font-bold text-navy">
                {editingLogId
                  ? 'Günlük kaydı düzenle'
                  : 'Yeni günlük kayıt'}
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-[12rem_1fr]">
                <Input
                  label="Tarih"
                  type="date"
                  value={logDate}
                  onChange={(event) => onLogDateChange(event.target.value)}
                />
                <Textarea
                  label="Gün içeriği"
                  value={content}
                  onChange={(event) => onContentChange(event.target.value)}
                />
              </div>
              <div className="mt-3 flex gap-2">
                <Button loading={isSaving} onClick={onSubmit}>
                  {editingLogId ? 'Kaydı güncelle' : 'Kayıt ekle'}
                </Button>
                {editingLogId ? (
                  <Button variant="outline" onClick={onCancel}>
                    Vazgeç
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}
        </>
      )}
    </Panel>
  )
}
