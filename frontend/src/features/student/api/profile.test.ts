import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { fetchStudentProfile, updateStudentProfile } from './profile'

describe('student profile API', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches the existing student profile endpoint', async () => {
    const result = { id: 'student-1', phone: '05551234567', address: 'Konya' }
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: result } as never)

    await expect(fetchStudentProfile()).resolves.toBe(result)
    expect(get).toHaveBeenCalledWith('/student/profile')
  })

  it('updates the existing contact fields using PATCH', async () => {
    const input = { phone: null, address: 'Selçuklu, Konya' }
    const result = { id: 'student-1', ...input }
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: result } as never)

    await expect(updateStudentProfile(input)).resolves.toBe(result)
    expect(patch).toHaveBeenCalledWith('/student/profile', input)
  })
})
