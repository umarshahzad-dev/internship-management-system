import { useQuery } from '@tanstack/react-query'
import { fetchHistoricalTerms, fetchReportDepartments } from '../api'
import type { HistoricalTerm } from '../api'

export function useAdminReportLookups() {
  const departments = useQuery({
    queryKey: ['admin', 'departments'],
    queryFn: fetchReportDepartments,
  })
  const history = useQuery<HistoricalTerm[]>({
    queryKey: ['admin', 'historical-terms'],
    queryFn: fetchHistoricalTerms,
  })

  return { departments, history }
}
