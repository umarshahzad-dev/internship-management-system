import { api } from '../../../lib/api'

export interface AcademicStudentListItem {
  id: string
  studentNumber: string
  fullName: string
  classYear: string
  currentInternshipStatus: string | null
  lastInternshipAt: string | null
}

export interface AcademicStudentHistory {
  student: {
    id: string
    fullName: string
    studentNumber: string
    email: string
  }
  internships: Array<{
    id: string
    companyName: string
    startDate: string
    endDate: string
    status: string
    academicFinalizedAt: string | null
    createdAt: string
  }>
}

export interface AcademicStudentListResponse {
  items: AcademicStudentListItem[]
  total: number
  page: number
  limit: number
}

export async function fetchAcademicStudents(
  search: string,
  status: string,
  page: number,
  limit: number,
): Promise<AcademicStudentListResponse> {
  const { data } = await api.get<AcademicStudentListResponse>('/academic/students', {
    params: {
      search: search.trim() || undefined,
      status: status || undefined,
      page,
      limit,
    },
  })
  return data
}

export async function fetchAcademicStudentHistory(
  studentId: string,
): Promise<AcademicStudentHistory> {
  const { data } = await api.get<AcademicStudentHistory>(
    `/academic/students/${studentId}/history`,
  )
  return data
}
