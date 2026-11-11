import { api } from '../../../lib/api'

export async function fetchInternshipGrade(internshipId: string): Promise<unknown> {
  const { data } = await api.get(`/internships/${internshipId}/grade`)
  return data
}

export function submitAcademicScore(
  internshipId: string,
  logQuality: number,
  reportQuality: number,
) {
  return api.post(`/internships/${internshipId}/academic-score`, {
    logQuality,
    reportQuality,
  })
}
