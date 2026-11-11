import { api } from '../../../lib/api'

export interface UpdateUserProfileInput {
  phone: string | null
  address: string | null
}

export function updateUserProfile(input: UpdateUserProfileInput) {
  return api.patch('/users/me', input)
}
