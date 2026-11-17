import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import {
  fetchCurrentUserProfile,
  fetchProfileDepartments,
  getCurrentUserPhotoUrl,
  updateUserProfile,
  uploadProfilePhoto,
} from './user-profile'

describe('user profile API service', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches the existing current-user profile endpoint', async () => {
    const result = { id: 'user-1', role: 'ACADEMIC' }
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: result } as never)

    await expect(fetchCurrentUserProfile()).resolves.toBe(result)
    expect(get).toHaveBeenCalledWith('/auth/me')
  })

  it('fetches profile department options and keeps the items fallback', async () => {
    const result = [{ id: 'department-1', name: 'Computer Engineering' }]
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { items: result } } as never)

    await expect(fetchProfileDepartments()).resolves.toBe(result)
    expect(get).toHaveBeenCalledWith('/departments')
  })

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

  it('builds the current-user photo URL with the supplied cache buster', () => {
    expect(getCurrentUserPhotoUrl(123)).toBe('/api/v1/users/me/photo?t=123')
  })
})
