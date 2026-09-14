import { CheckCircle2, Circle, Clock } from 'lucide-react'

interface PipelineTrackerProps {
  status: string
}

interface StepDefinition {
  id: string
  label: string
  statuses: string[]
}

const STEPS: StepDefinition[] = [
  { id: '1', label: 'Başvuru', statuses: ['DRAFT', 'PENDING_COMMISSION', 'REVISION_REQUESTED'] },
  { id: '2', label: 'Komisyon Onayı', statuses: ['PENDING_COMMISSION', 'APPROVED_PENDING_SGK'] },
  { id: '3', label: 'SGK İşlemi', statuses: ['APPROVED_PENDING_SGK', 'ONGOING'] },
  { id: '4', label: 'Aktif Staj', statuses: ['ONGOING'] },
  { id: '5', label: 'Değerlendirme', statuses: ['PENDING_EVALUATION', 'EVALUATION'] },
  { id: '6', label: 'Tamamlandı', statuses: ['COMPLETED'] },
]

export function PipelineTracker({ status }: PipelineTrackerProps) {
  // Determine active step index (0-5)
  let activeIndex = 0
  if (status === 'COMPLETED') {
    activeIndex = 5
  } else if (status === 'PENDING_EVALUATION' || status === 'EVALUATION') {
    activeIndex = 4
  } else if (status === 'ONGOING') {
    activeIndex = 3
  } else if (status === 'APPROVED_PENDING_SGK') {
    activeIndex = 2
  } else if (status === 'PENDING_COMMISSION') {
    activeIndex = 1
  } else {
    // DRAFT, REVISION_REQUESTED
    activeIndex = 0
  }

  const isCompletedAll = status === 'COMPLETED'

  return (
    <div className="w-full bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-navy">Staj Süreç Takibi</h3>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-navy/5 text-navy border border-navy/10">
          <Clock className="w-3.5 h-3.5" />
          Mevcut Durum: {status}
        </span>
      </div>

      <div className="relative flex items-center justify-between">
        {/* Background connector track */}
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-gray-100 rounded-full z-0" />
        {/* Active connector progress */}
        <div
          className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-navy transition-all duration-500 rounded-full z-0"
          style={{ width: `${(activeIndex / (STEPS.length - 1)) * 100}%` }}
        />

        {STEPS.map((step, idx) => {
          const isDone = isCompletedAll ? true : idx < activeIndex
          const isCurrent = !isCompletedAll && idx === activeIndex

          return (
            <div key={step.id} className="relative z-10 flex flex-col items-center group">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all duration-200 shadow-sm ${
                  isDone
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : isCurrent
                    ? 'border-navy bg-white text-navy ring-4 ring-navy/10 scale-110 font-bold'
                    : 'border-gray-200 bg-white text-gray-400'
                }`}
              >
                {isDone ? (
                  <CheckCircle2 className="h-5 w-5" />
                ) : isCurrent ? (
                  <span className="text-sm font-bold text-navy">{idx + 1}</span>
                ) : (
                  <Circle className="h-4 w-4" />
                )}
              </div>
              <span
                className={`mt-2 text-xs text-center transition-colors whitespace-nowrap ${
                  isCurrent
                    ? 'font-bold text-navy'
                    : isDone
                    ? 'font-semibold text-emerald-700'
                    : 'text-gray-400 font-medium'
                }`}
              >
                {step.label}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
