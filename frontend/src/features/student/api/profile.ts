import { api } from '../../../lib/api'
import type { StudentProfileData } from '../types'

export async function fetchStudentProfile(): Promise<StudentProfileData> {
  const { data } = await api.get<StudentProfileData>('/student/profile')
  return data
}

export async function updateStudentProfile(
  input: Pick<StudentProfileData, 'phone' | 'address'>,
): Promise<StudentProfileData> {
  const { data } = await api.patch<StudentProfileData>('/student/profile', input)
  return data
}
