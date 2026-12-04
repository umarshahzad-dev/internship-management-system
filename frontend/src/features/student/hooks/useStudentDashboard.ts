import { useQuery } from '@tanstack/react-query'
import { useOptionalAuth } from '../../auth'
import { fetchStudentDashboard } from '../api/dashboard'
import type { StudentDashboardData } from '../types'

export function useStudentDashboard(options?: { enabled?: boolean }) {
  const auth = useOptionalAuth()
  const userId = auth?.user?.id
  return useQuery<StudentDashboardData>({
    queryKey: userId ? ['student', 'dashboard', userId] : ['student', 'dashboard'],
    queryFn: fetchStudentDashboard,
    enabled: options?.enabled ?? true,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  })
}
