import { api } from '../../../lib/api'
import type { StudentInternshipDetail } from '../types'

export async function fetchStudentInternshipDetail(id: string): Promise<StudentInternshipDetail> {
  const { data } = await api.get<StudentInternshipDetail>(`/student/internships/${id}`)
  return data
}

export function withdrawStudentInternship(id: string) {
  return api.post(`/student/internships/${id}/withdraw`)
}

export function resendStudentEmployerLink(id: string) {
  return api.post(`/student/internships/${id}/resend-employer-link`)
}

export async function fetchStudentInternshipDocument(endpoint: string): Promise<Blob> {
  const response = await api.get<Blob>(endpoint, { responseType: 'blob' })
  return response.data
}
