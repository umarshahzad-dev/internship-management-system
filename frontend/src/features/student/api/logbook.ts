import { api } from '../../../lib/api'
import type { ExpectedWorkingDay } from '../types'

export async function fetchStudentExpectedWorkingDays(internshipId: string): Promise<ExpectedWorkingDay[]> {
  const { data } = await api.get<ExpectedWorkingDay[]>(`/student/internships/${internshipId}/daily-logs`)
  return data
}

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

export function getStudentDailyLogAttachmentUrl(logId: string | null): string {
  return `/api/v1/daily-logs/${logId}/attachment`
}
