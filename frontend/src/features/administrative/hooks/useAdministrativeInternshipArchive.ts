import { useQuery } from '@tanstack/react-query'
import { fetchAdministrativeSgkRows } from '../../sgk'

export function useAdministrativeInternshipArchive<T>() {
  return useQuery<T[]>({
    queryKey: ['sgk', 'administrative', 'internships-archive'],
    queryFn: () => fetchAdministrativeSgkRows<T>(200),
  })
}
