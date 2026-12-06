import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../lib/api'
import { changePassword, confirmPasswordReset, requestPasswordReset } from './auth.service'

describe('auth service', () => {
  afterEach(() => vi.restoreAllMocks())

  it('sends the current password-change request and payload', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)

    await changePassword('current-password', 'next-password')

    expect(post).toHaveBeenCalledWith('/auth/change-password', {
      currentPassword: 'current-password',
      newPassword: 'next-password',
    })
  })

  it('requests a password reset using the supplied email', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)

    await requestPasswordReset('student@ktun.edu.tr')

    expect(post).toHaveBeenCalledWith('/auth/password-reset/request', {
      email: 'student@ktun.edu.tr',
    })
  })

  it('confirms a password reset using the supplied token and new password', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)

    await confirmPasswordReset('reset-token', 'Secure-pass-1')

    expect(post).toHaveBeenCalledWith('/auth/password-reset/confirm', {
      token: 'reset-token',
      newPassword: 'Secure-pass-1',
    })
  })
})
