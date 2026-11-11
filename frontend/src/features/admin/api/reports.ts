import { api, unwrapPaginated } from '../../../lib/api'

export interface ReportSummary {
  totalApplications: number
  pendingApplications: number
  completedApplications: number
}

export interface DepartmentOption {
  id: string
  name: string
}

export interface HistoricalTerm {
  id: string
  name: string
  totalApplications: number
  archivedAt: string
}

export async function fetchReportSummary(): Promise<ReportSummary> {
  const { data } = await api.get<ReportSummary>('/reports/summary')
  return data
}

export async function fetchReportDepartments(): Promise<DepartmentOption[]> {
  const { data } = await api.get('/departments')
  return unwrapPaginated(data) as DepartmentOption[]
}

export async function fetchHistoricalTerms(): Promise<HistoricalTerm[]> {
  const { data } = await api.get<HistoricalTerm[]>('/admin/historical-terms')
  return data
}

export async function exportAdminReport(params: Record<string, string>): Promise<Blob> {
  const { data } = await api.get<Blob>('/reports/export', {
    params,
    responseType: 'blob',
  })
  return data
}

export async function downloadHistoricalReport(termId: string): Promise<Blob> {
  const { data } = await api.get<Blob>(`/admin/reports/historical/${termId}`, {
    responseType: 'blob',
  })
  return data
}
