import { api } from '../../../lib/api'

export interface UpdateUserProfileInput {
  phone: string | null
  address: string | null
}

export interface UploadProfilePhotoResponse {
  profilePhotoPath: string
}

export function updateUserProfile(input: UpdateUserProfileInput) {
  return api.patch('/users/me', input)
}

export function uploadProfilePhoto(formData: FormData) {
  return api.post<UploadProfilePhotoResponse>('/users/me/photo', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}
