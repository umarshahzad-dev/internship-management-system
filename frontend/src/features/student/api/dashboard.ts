import { api } from '../../../lib/api'
import type { StudentDashboardData, UpcomingCalendar } from '../types'

export async function fetchStudentDashboard(): Promise<StudentDashboardData> {
  const { data } = await api.get<StudentDashboardData>('/student/dashboard')
  return data
}

export async function fetchStudentCalendar(): Promise<UpcomingCalendar> {
  const { data } = await api.get<UpcomingCalendar>('/student/calendar')
  return data
}
