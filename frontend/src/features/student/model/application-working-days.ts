export interface ApplicationHolidayDate {
  date: string
}

export function calculateApplicationWorkingDays(
  startDate: string,
  endDate: string,
  holidays: ApplicationHolidayDate[],
): number {
  if (!startDate || !endDate) return 0

  const start = new Date(startDate)
  const end = new Date(endDate)
  if (start > end) return 0

  const holidaySet = new Set(
    holidays.map((holiday) => new Date(holiday.date).toISOString().slice(0, 10)),
  )

  let count = 0
  const current = new Date(start)
  while (current <= end) {
    const dayOfWeek = current.getUTCDay()
    if (dayOfWeek >= 1 && dayOfWeek <= 5) {
      const date = current.toISOString().slice(0, 10)
      if (!holidaySet.has(date)) count++
    }
    current.setUTCDate(current.getUTCDate() + 1)
  }

  return count
}
