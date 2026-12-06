import { api } from '../../../lib/api'

export interface AcademicProfileData {
  id: string
  email: string
  firstName: string
  lastName: string
  role: string
  departmentId: string
  departmentName: string
  facultyName: string
  phone: string
  address: string
  tcKimlik?: string
  profilePhotoPath?: string | null
}

export interface UpdateAcademicProfileInput {
  phone?: string
  address?: string
}

export async function fetchAcademicProfile(): Promise<AcademicProfileData> {
  const { data } = await api.get<AcademicProfileData>('/academic/profile')
  return data
}

export function updateAcademicProfile(input: UpdateAcademicProfileInput) {
  return api.patch('/academic/profile', input)
}
