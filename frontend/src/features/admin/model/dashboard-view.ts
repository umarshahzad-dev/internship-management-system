import type { AdminDashboardSummary } from '../api'

type LegacyDashboardFields = {
  totalInternships?: number
  pendingInternships?: number
  completedInternships?: number
  activeInternships?: number
  byStatus?: Record<string, number>
  byDepartment?: Array<{
    departmentId: string
    departmentName: string
    count: number
  }>
}

export interface AdminDashboardView {
  termName: string
  kpis: AdminDashboardSummary['kpis']
  statusDistribution: AdminDashboardSummary['statusDistribution']
  maxStatus: number
  departmentDistribution: AdminDashboardSummary['departmentDistribution']
  departmentDistributionTotals:
    | AdminDashboardSummary['departmentDistributionTotals']
    | undefined
  warnings: string[]
  activePipelinePercentage: number
  totalFiles: number
  lastSyncAt: string | undefined
}

export function getAdminDashboardView(
  summary: AdminDashboardSummary | undefined,
): AdminDashboardView {
  const legacy = summary as (AdminDashboardSummary & LegacyDashboardFields) | undefined
  const statusDistribution =
    summary?.statusDistribution ??
    Object.entries(legacy?.byStatus ?? {}).map(([status, count]) => ({
      status,
      label: status,
      count,
    }))

  return {
    termName: summary?.term?.name ?? 'Aktif dönem',
    kpis: summary?.kpis ?? {
      totalApplications: legacy?.totalInternships ?? 0,
      pendingSgk: legacy?.pendingInternships ?? 0,
      activeInternships: legacy?.activeInternships ?? 0,
      completed: legacy?.completedInternships ?? 0,
      activeCompanies: 0,
      pendingActions: 0,
      rejectedOrRevision: 0,
      activeUsers: 0,
    },
    statusDistribution,
    maxStatus: Math.max(1, ...statusDistribution.map((item) => item.count)),
    departmentDistribution:
      summary?.departmentDistribution ??
      (legacy?.byDepartment ?? []).map((item) => ({
        departmentId: item.departmentId,
        name: item.departmentName,
        total: item.count,
        active: 0,
        completed: 0,
      })),
    departmentDistributionTotals: summary?.departmentDistributionTotals,
    warnings: summary?.warnings ?? [],
    activePipelinePercentage: summary?.activePipelinePercentage ?? 0,
    totalFiles: summary?.totalFiles ?? 0,
    lastSyncAt: summary?.lastSyncAt,
  }
}
