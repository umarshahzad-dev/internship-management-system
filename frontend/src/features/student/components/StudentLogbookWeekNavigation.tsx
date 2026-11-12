import { AlertTriangle, CheckCircle2, ChevronDown, ChevronRight, Circle } from 'lucide-react'
import type { LogbookWeekGroup } from '../model/logbook-weeks'

interface StudentLogbookWeekNavigationProps {
  groups: LogbookWeekGroup[]
  totalDays: number
  filledDaysCount: number
  selectedDayIndex: number
  collapsedWeeks: Record<number, boolean>
  onToggleWeek: (weekIndex: number) => void
  onSelectDay: (originalIndex: number) => void
}

export function StudentLogbookWeekNavigation({
  groups,
  totalDays,
  filledDaysCount,
  selectedDayIndex,
  collapsedWeeks,
  onToggleWeek,
  onSelectDay,
}: StudentLogbookWeekNavigationProps) {
  return (
    <div className="md:col-span-4 lg:col-span-3 border-r border-gray-200 flex flex-col bg-gray-50/50">
      <div className="p-4 border-b border-gray-200 bg-white">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-navy">
            Staj Günleri
          </span>
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-navy/5 text-navy">
            {filledDaysCount} / {totalDays} Gün
          </span>
        </div>
        <div className="mt-2 w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-emerald-600 h-1.5 rounded-full transition-all duration-300"
            style={{ width: `${totalDays ? (filledDaysCount / totalDays) * 100 : 0}%` }}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto max-h-[500px]">
        {groups.map((group) => {
          const isCollapsed = collapsedWeeks[group.weekIndex]
          const hasSelectedDay = group.days.some((day) => day.originalIndex === selectedDayIndex)

          return (
            <div key={group.weekIndex} className="border-b border-gray-200/60 last:border-b-0">
              <button
                type="button"
                onClick={() => onToggleWeek(group.weekIndex)}
                className={`w-full flex items-center justify-between px-3 py-2 text-left transition ${
                  hasSelectedDay ? 'bg-navy/5 font-semibold text-navy' : 'bg-gray-100/70 hover:bg-gray-100 text-gray-700'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  {isCollapsed ? (
                    <ChevronRight className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 text-navy shrink-0" />
                  )}
                  <span className="text-xs font-bold text-navy truncate">{group.label}</span>
                  <span className="text-[10px] text-gray-400 hidden sm:inline">
                    (Gün {group.days[0]?.day.dayNumber}-{group.days[group.days.length - 1]?.day.dayNumber})
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {group.hasRevision && (
                    <span className="flex items-center gap-0.5 rounded px-1 py-0.5 text-[9px] font-bold bg-rose-100 text-rose-800">
                      <AlertTriangle className="h-2.5 w-2.5" />
                      Revizyon
                    </span>
                  )}
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      group.filledCount === group.days.length
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    {group.filledCount}/{group.days.length}
                  </span>
                </div>
              </button>

              {!isCollapsed && (
                <div className="divide-y divide-gray-100 bg-white">
                  {group.days.map(({ day, originalIndex }) => {
                    const isSelected = originalIndex === selectedDayIndex
                    return (
                      <button
                        key={day.date}
                        type="button"
                        onClick={() => onSelectDay(originalIndex)}
                        className={`w-full flex items-center justify-between px-3 py-2.5 text-left transition pl-6 ${
                          isSelected
                            ? 'bg-navy text-white font-semibold shadow-sm'
                            : day.isRevisionFlagged
                            ? 'bg-rose-50/70 hover:bg-rose-50 text-rose-950 font-medium'
                            : day.isFilled
                            ? 'hover:bg-gray-50 text-gray-800'
                            : 'hover:bg-gray-50 text-gray-500'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                              isSelected
                                ? 'bg-white text-navy'
                                : day.isFilled
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-gray-200 text-gray-600'
                            }`}
                          >
                            {day.dayNumber}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-medium truncate">
                              {new Date(day.date).toLocaleDateString('tr-TR', {
                                day: 'numeric',
                                month: 'short',
                                weekday: 'short',
                              })}
                            </p>
                            {day.department && (
                              <p
                                className={`text-[10px] truncate max-w-[110px] ${
                                  isSelected ? 'text-white/80' : 'text-gray-400'
                                }`}
                              >
                                {day.department}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="shrink-0 ml-2">
                          {day.isRevisionFlagged ? (
                            <AlertTriangle
                              className={`h-3.5 w-3.5 ${isSelected ? 'text-amber-300' : 'text-rose-600'}`}
                            />
                          ) : day.isFilled ? (
                            <CheckCircle2
                              className={`h-3.5 w-3.5 ${isSelected ? 'text-emerald-300' : 'text-emerald-600'}`}
                            />
                          ) : (
                            <Circle className={`h-3.5 w-3.5 ${isSelected ? 'text-white/40' : 'text-gray-300'}`} />
                          )}
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
