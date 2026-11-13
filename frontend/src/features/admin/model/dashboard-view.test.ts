import { describe, expect, it } from 'vitest'
import type { AdminDashboardSummary } from '../api'
import { getAdminDashboardView } from './dashboard-view'

describe('getAdminDashboardView', () => {
  it('preserves the current legacy summary defaults and projections', () => {
    const view = getAdminDashboardView({
      totalInternships: 77,
      pendingInternships: 8,
      activeInternships: 22,
      completedInternships: 40,
      byStatus: { ONGOING: 4, REJECTED: 3 },
      byDepartment: [
        { departmentId: 'dep-legacy', departmentName: 'Eski Bölüm', count: 77 },
      ],
    } as unknown as AdminDashboardSummary)

    expect(view).toEqual({
      termName: 'Aktif dönem',
      kpis: {
        totalApplications: 77,
        pendingSgk: 8,
        activeInternships: 22,
        completed: 40,
        activeCompanies: 0,
        pendingActions: 0,
        rejectedOrRevision: 0,
        activeUsers: 0,
      },
      statusDistribution: [
        { status: 'ONGOING', label: 'ONGOING', count: 4 },
        { status: 'REJECTED', label: 'REJECTED', count: 3 },
      ],
      maxStatus: 4,
      departmentDistribution: [
        {
          departmentId: 'dep-legacy',
          name: 'Eski Bölüm',
          total: 77,
          active: 0,
          completed: 0,
        },
      ],
      departmentDistributionTotals: undefined,
      warnings: [],
      activePipelinePercentage: 0,
      totalFiles: 0,
      lastSyncAt: undefined,
    })
  })

  it('passes through modern summary projections and uses the existing minimum chart scale', () => {
    const kpis: AdminDashboardSummary['kpis'] = {
      totalApplications: 1,
      pendingSgk: 0,
      activeInternships: 1,
      completed: 0,
      activeCompanies: 1,
      pendingActions: 0,
      rejectedOrRevision: 0,
      activeUsers: 2,
    }
    const statuses: AdminDashboardSummary['statusDistribution'] = []
    const departments: AdminDashboardSummary['departmentDistribution'] = []
    const departmentTotals = { total: 0, active: 0, completed: 0 }
    const warnings = ['Existing warning']
    const summary = {
      term: { id: 'term-1', name: '2030 Güz' },
      kpis,
      statusDistribution: statuses,
      departmentDistribution: departments,
      departmentDistributionTotals: departmentTotals,
      warnings,
      activePipelinePercentage: 12.5,
      totalFiles: 9,
      lastSyncAt: '2030-01-02T03:04:00.000Z',
    }

    expect(getAdminDashboardView(summary)).toEqual({
      termName: '2030 Güz',
      kpis,
      statusDistribution: statuses,
      maxStatus: 1,
      departmentDistribution: departments,
      departmentDistributionTotals: departmentTotals,
      warnings,
      activePipelinePercentage: 12.5,
      totalFiles: 9,
      lastSyncAt: '2030-01-02T03:04:00.000Z',
    })
  })
})
