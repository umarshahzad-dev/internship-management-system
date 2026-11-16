import { useQuery } from '@tanstack/react-query'
import { fetchAdminInternships } from '../api/internships'

export function useAdminInternshipList(
  status: string,
  term: string,
  page: number,
) {
  return useQuery({
    queryKey: ['admin', 'internships', { status, term, page }],
    queryFn: () => fetchAdminInternships(status, term, page),
  })
}
