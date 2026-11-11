import { api } from '../../../lib/api'
import type { StudentDashboardData } from '../types'

export async function fetchStudentDashboard(): Promise<StudentDashboardData> {
  const { data } = await api.get<StudentDashboardData>('/student/dashboard')
  return data
}
