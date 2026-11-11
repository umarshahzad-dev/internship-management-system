import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { updateUserProfile, uploadProfilePhoto } from './user-profile'

describe('user profile API service', () => {
  afterEach(() => vi.restoreAllMocks())

  it('patches the current-user endpoint with the existing profile fields', async () => {
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: {} } as never)
    const input = { phone: '+90 555 000 00 00', address: null }

    await updateUserProfile(input)

    expect(patch).toHaveBeenCalledWith('/users/me', input)
  })

  it('uploads the current user photo using the existing multipart request', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { profilePhotoPath: '/files/photo.png' } } as never)
    const formData = new FormData()
    formData.append('file', new Blob(['photo']), 'photo.png')

    await uploadProfilePhoto(formData)

    expect(post).toHaveBeenCalledWith('/users/me/photo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  })
})
