import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { fetchAcademicProfile, updateAcademicProfile } from './profile'
import type { AcademicProfileData } from './profile'

describe('academic profile API service', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches the current academic profile', async () => {
    const profile = { id: 'academic-1', phone: '', address: '' } as AcademicProfileData
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: profile } as never)

    await expect(fetchAcademicProfile()).resolves.toBe(profile)
    expect(get).toHaveBeenCalledWith('/academic/profile')
  })

  it('updates only the profile fields supplied by the page', async () => {
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: {} } as never)
    const input = { phone: '555 123 4567', address: 'Office 204' }

    await updateAcademicProfile(input)

    expect(patch).toHaveBeenCalledWith('/academic/profile', input)
  })
})
