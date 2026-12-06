import { api } from '../../../lib/api'

export interface StudentFileDocument {
  id?: string
  name: string
  type: string
  source: string
  uploadedAt?: string
  downloadUrl: string
}

export interface StudentFileInternship {
  id: string
  status: string
  startDate: string
  endDate: string
  companyName: string | null
  documents: StudentFileDocument[]
  statusHistory: Array<{
    fromStatus: string
    toStatus: string
    reason: string | null
    changedAt: string
    changedBy: string | null
  }>
  sgkStatus: string | null
  employerEvaluation: {
    method: string
    employerName: string
    grades: Record<string, unknown>
    submittedAt: string
  } | null
  finalGrade: {
    result: string
    notes: string | null
    finalizedAt: string
    finalScore?: number
  } | null
}

export interface StudentFileResponse {
  student: {
    id: string
    firstName: string
    lastName: string
    studentNumber: string | null
    tcKimlik: string | null
    email: string
    phone: string | null
    address: string | null
    departmentName: string | null
  }
  internships: StudentFileInternship[]
}

export async function fetchStudentFile(
  audience: 'academic' | 'admin-staff',
  id: string | undefined,
): Promise<StudentFileResponse> {
  const endpoint = audience === 'academic'
    ? `/academic/students/${id}/file`
    : `/admin-staff/students/${id}/file`
  const { data } = await api.get<StudentFileResponse>(endpoint)
  return data
}
