import { api } from '../../../lib/api'

export interface AcademicDashboardStats {
  pendingApplications: number
  pendingEvaluations: number
  revisionRequested: number
  activeInternships: number
}

export async function fetchAcademicDashboardStats(): Promise<AcademicDashboardStats> {
  const { data } = await api.get<AcademicDashboardStats>('/academic/dashboard')
  return data
}
