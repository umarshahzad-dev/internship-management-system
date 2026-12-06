import type { DailyLog } from '../internship.types'

export interface DailyLogDay {
  date: string
  entries: DailyLog[]
}

export function groupDailyLogs(logs: DailyLog[]): DailyLogDay[] {
  const grouped = new Map<string, DailyLog[]>()
  for (const log of logs) {
    grouped.set(log.logDate, [...(grouped.get(log.logDate) ?? []), log])
  }
  return [...grouped.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, entries]) => ({ date, entries }))
}
