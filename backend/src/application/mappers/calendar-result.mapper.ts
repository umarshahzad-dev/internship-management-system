export interface CalendarResultSource {
  id: string
  termName: string
  applicationStart: Date
  applicationEnd: Date
  internshipStart: Date
  internshipEnd: Date
}

export function mapCalendarResult(calendar: CalendarResultSource) {
  return {
    id: calendar.id,
    termName: calendar.termName,
    applicationStart: calendar.applicationStart.toISOString().slice(0, 10),
    applicationEnd: calendar.applicationEnd.toISOString().slice(0, 10),
    internshipStart: calendar.internshipStart.toISOString().slice(0, 10),
    internshipEnd: calendar.internshipEnd.toISOString().slice(0, 10),
  }
}
