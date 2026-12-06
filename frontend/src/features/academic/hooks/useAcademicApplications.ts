import { useQuery } from '@tanstack/react-query'
import { fetchApplication, fetchApplications } from '../api/applications'

export function useAcademicApplications(
  status: string,
  search: string,
  page: number,
  limit: number,
) {
  return useQuery({
    queryKey: ['academic', 'applications', status, search, page],
    queryFn: () => fetchApplications({
      status,
      search: search.trim() || undefined,
      page,
      limit,
    }),
  })
}

export function useAcademicApplicationDetail(applicationId: string | null) {
  return useQuery({
    queryKey: ['academic', 'application', applicationId],
    queryFn: async () => {
      if (!applicationId) return null
      return fetchApplication(applicationId)
    },
    enabled: Boolean(applicationId),
  })
}
