import { useQuery } from '@tanstack/react-query'
import {
  fetchAdminDashboardSummary,
  fetchHistoricalTerms,
  fetchReportDepartments,
} from '../api'
import type { AdminDashboardSummary, HistoricalTerm } from '../api'

export function useAdminDashboardData(departmentId: string) {
  const departments = useQuery({
    queryKey: ['admin', 'departments'],
    queryFn: fetchReportDepartments,
  })
  const summary = useQuery<AdminDashboardSummary>({
    queryKey: ['admin', 'dashboard', 'summary', { departmentId: departmentId || undefined }],
    queryFn: () => fetchAdminDashboardSummary(departmentId || undefined),
  })
  const history = useQuery<HistoricalTerm[]>({
    queryKey: ['admin', 'historical-terms'],
    queryFn: fetchHistoricalTerms,
  })

  return { departments, summary, history }
}
