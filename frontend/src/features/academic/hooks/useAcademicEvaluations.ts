import { useQuery } from '@tanstack/react-query'
import { fetchEvaluation, fetchEvaluations } from '../api/evaluations'

export function useAcademicEvaluations(
  activeTab: string,
  search: string,
  page: number,
  pageSize: number,
) {
  return useQuery({
    queryKey: ['academic', 'evaluations', activeTab, search, page],
    queryFn: () => fetchEvaluations(
      activeTab === 'ALL' ? undefined : activeTab,
      page,
      pageSize,
    ),
  })
}

export function useAcademicEvaluationDetail(internshipId: string | null) {
  return useQuery({
    queryKey: ['academic', 'evaluation-detail', internshipId],
    queryFn: async () => {
      if (!internshipId) return null
      return fetchEvaluation(internshipId)
    },
    enabled: Boolean(internshipId),
  })
}
