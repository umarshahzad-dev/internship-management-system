import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../lib/api'
import { changePassword } from './auth.service'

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
})
