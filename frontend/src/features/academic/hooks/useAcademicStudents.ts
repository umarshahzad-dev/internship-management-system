import { useQuery } from '@tanstack/react-query'
import { fetchAcademicStudentHistory, fetchAcademicStudents } from '../api/students'

interface AcademicStudentListQuery {
  search: string
  status: string
  page: number
  limit: number
}

export function useAcademicStudents({ search, status, page, limit }: AcademicStudentListQuery) {
  return useQuery({
    queryKey: ['academic', 'students', search, page, status],
    queryFn: () => fetchAcademicStudents(search, status, page, limit),
  })
}

export function useAcademicStudentHistory(studentId: string | null) {
  return useQuery({
    queryKey: ['academic', 'student-history', studentId],
    queryFn: () => studentId ? fetchAcademicStudentHistory(studentId) : null,
    enabled: Boolean(studentId),
  })
}
