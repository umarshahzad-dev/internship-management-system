import { api } from '../../../lib/api'

export function createStudentDailyLog(internshipId: string, formData: FormData) {
  return api.post(`/student/internships/${internshipId}/daily-logs`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

export function updateStudentDailyLog(id: string, formData: FormData) {
  return api.patch(`/student/daily-logs/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

export async function submitStudentLogbook(internshipId: string): Promise<unknown> {
  const { data } = await api.post(`/student/internships/${internshipId}/submit-logbook`)
  return data
}
