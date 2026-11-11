import { api } from '../../../lib/api'

export interface AdminDashboardSummary {
  term: { id: string; name: string } | null
  kpis: Record<
    | 'totalApplications'
    | 'pendingSgk'
    | 'activeInternships'
    | 'completed'
    | 'activeCompanies'
    | 'pendingActions'
    | 'rejectedOrRevision'
    | 'activeUsers',
    number
  >
  statusDistribution: Array<{ status: string; label: string; count: number }>
  departmentDistribution: Array<{
    departmentId: string
    name: string
    total: number
    active: number
    completed: number
  }>
  departmentDistributionTotals: { total: number; active: number; completed: number }
  warnings: string[]
  activePipelinePercentage: number
  totalFiles: number
  lastSyncAt: string
}

export async function fetchAdminDashboardSummary(
  departmentId: string | undefined,
): Promise<AdminDashboardSummary> {
  const { data } = await api.get<AdminDashboardSummary>('/admin/dashboard-summary', {
    params: departmentId ? { departmentId } : undefined,
  })
  return data
}

export async function downloadCurrentTermReport(departmentId: string): Promise<Blob> {
  const { data } = await api.get<Blob>('/admin/reports/current-term', {
    responseType: 'blob',
    params: departmentId ? { departmentId } : undefined,
  })
  return data
}
