import { api } from '../../../lib/api'

export interface UserProfileResponse {
  id: string
  email: string
  firstName: string
  lastName: string
  role: string
  departmentId: string | null
  departmentName?: string | null
  profilePhotoPath: string | null
  phone?: string | null
  address?: string | null
}

export type ProfileRecord = UserProfileResponse

export interface ProfileDepartmentOption {
  id: string
  name: string
}

export interface UpdateUserProfileInput {
  phone: string | null
  address: string | null
}

export interface UploadProfilePhotoResponse {
  profilePhotoPath: string
}

export async function fetchCurrentUserProfile(): Promise<UserProfileResponse> {
  const { data } = await api.get<UserProfileResponse>('/auth/me')
  return data
}

export async function fetchProfileDepartments(): Promise<ProfileDepartmentOption[]> {
  const { data } = await api.get<{ items?: ProfileDepartmentOption[] }>('/departments')
  return data.items || []
}

export function updateUserProfile(input: UpdateUserProfileInput) {
  return api.patch('/users/me', input)
}

export function uploadProfilePhoto(formData: FormData) {
  return api.post<UploadProfilePhotoResponse>('/users/me/photo', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

export function getCurrentUserPhotoUrl(cacheBuster: number): string {
  return `/api/v1/users/me/photo?t=${cacheBuster}`
}
