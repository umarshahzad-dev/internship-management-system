import { api } from '../../lib/api'
import { csrfStore } from '../../lib/csrf-store'
import type { LoginRequest, LoginResponse, UserProfile } from './auth.types'

interface CsrfResponse { csrfToken: string }

export async function fetchCurrentUser(): Promise<UserProfile> {
  const { data } = await api.get<UserProfile>('/auth/me')
  return data
}

export async function fetchCsrfToken(): Promise<string> {
  const { data } = await api.get<CsrfResponse>('/auth/csrf')
  return data.csrfToken
}

export async function logoutRequest(): Promise<void> {
  await api.post('/auth/logout')
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await api.post('/auth/change-password', { currentPassword, newPassword })
}

export async function requestPasswordReset(email: string): Promise<void> {
  await api.post('/auth/password-reset/request', { email })
}

export async function confirmPasswordReset(token: string, newPassword: string): Promise<void> {
  await api.post('/auth/password-reset/confirm', { token, newPassword })
}

export async function login(credentials: LoginRequest): Promise<UserProfile> {
  const { data } = await api.post<LoginResponse>('/auth/login', credentials)
  if (data.csrfToken) {
    csrfStore.setToken(data.csrfToken)
  } else {
    const csrfResponse = await api.get<CsrfResponse>('/auth/csrf')
    csrfStore.setToken(csrfResponse.data.csrfToken)
  }
  return data.user
}
