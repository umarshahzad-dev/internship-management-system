import { useQuery } from '@tanstack/react-query'
import type { UserRole } from '../../auth'
import { fetchDashboardOperations } from '../api/dashboard'

export function useDashboardOperations(role: UserRole) {
  return useQuery({
    queryKey: ['dashboard', 'operations', role],
    queryFn: () => fetchDashboardOperations(role),
  })
}
