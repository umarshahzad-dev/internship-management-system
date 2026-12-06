import { api } from '../../../lib/api'

export interface AdminInternship {
  id: string
  studentName: string
  studentNumber: string | null
  departmentName: string
  companyName: string
  startDate: string
  endDate: string
  status: string
  employerGrade: string
  employerScore?: number | null
  academicScore?: number | null
  finalScore?: number | null
  letterGrade?: string | null
  officialOutcome?: 'PASS' | 'FAIL' | null
  readOnly: true
}

export async function fetchAdminInternships(
  status: string,
  term: string,
  page: number,
) {
  const { data } = await api.get<{ items: AdminInternship[]; total: number }>(
    '/admin/internships',
    { params: { status: status || undefined, term: term || undefined, page, pageSize: 20 } },
  )
  return data
}

export async function fetchAdminInternship(id: string) {
  const { data } = await api.get<AdminInternship>(`/admin/internships/${id}`)
  return data
}
