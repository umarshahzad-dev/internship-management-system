import type { ExpectedWorkingDay } from '../types'

export interface LogbookWeekGroup {
  weekIndex: number
  label: string
  dateRange: string
  days: { day: ExpectedWorkingDay; originalIndex: number }[]
  filledCount: number
  hasRevision: boolean
}

export function groupLogbookDaysByWeek(days: ExpectedWorkingDay[]): LogbookWeekGroup[] {
  const groups: LogbookWeekGroup[] = []
  let currentGroup: LogbookWeekGroup | null = null
  let currentWeekNum = 0

  days.forEach((day, index) => {
    const date = new Date(day.date)
    const dayOfWeek = (date.getDay() + 6) % 7 // 0=Mon, 6=Sun
    const monday = new Date(date)
    monday.setDate(date.getDate() - dayOfWeek)
    const weekKey = monday.toISOString().slice(0, 10)

    if (!currentGroup || currentGroup.dateRange !== weekKey) {
      currentWeekNum++
      currentGroup = {
        weekIndex: currentWeekNum,
        label: `${currentWeekNum}. Hafta`,
        dateRange: weekKey,
        days: [],
        filledCount: 0,
        hasRevision: false,
      }
      groups.push(currentGroup)
    }

    currentGroup.days.push({ day, originalIndex: index })
    if (day.isFilled) currentGroup.filledCount++
    if (day.isRevisionFlagged) currentGroup.hasRevision = true
  })

  return groups
}
