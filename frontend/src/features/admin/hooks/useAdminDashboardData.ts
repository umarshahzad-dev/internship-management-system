import { useQuery } from '@tanstack/react-query'
import { fetchAdminDashboardSummary } from '../api'
import type { AdminDashboardSummary } from '../api'
import { useAdminReportLookups } from './useAdminReportLookups'

export function useAdminDashboardData(departmentId: string) {
  const { departments, history } = useAdminReportLookups()
  const summary = useQuery<AdminDashboardSummary>({
    queryKey: ['admin', 'dashboard', 'summary', { departmentId: departmentId || undefined }],
    queryFn: () => fetchAdminDashboardSummary(departmentId || undefined),
  })

  return { departments, summary, history }
}
