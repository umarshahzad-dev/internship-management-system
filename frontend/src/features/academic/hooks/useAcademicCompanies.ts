import { useQuery } from '@tanstack/react-query'
import { fetchAcademicCompanies } from '../api/companies'

export function useAcademicCompanies(search: string, page: number, pageSize: number) {
  return useQuery({
    queryKey: ['academic', 'companies', search, page],
    queryFn: () => fetchAcademicCompanies(search, page, pageSize),
  })
}
