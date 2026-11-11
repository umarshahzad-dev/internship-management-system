import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { updateUserProfile } from './user-profile'

describe('user profile API service', () => {
  afterEach(() => vi.restoreAllMocks())

  it('patches the current-user endpoint with the existing profile fields', async () => {
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: {} } as never)
    const input = { phone: '+90 555 000 00 00', address: null }

    await updateUserProfile(input)

    expect(patch).toHaveBeenCalledWith('/users/me', input)
  })
})
