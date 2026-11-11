import { afterEach, describe, expect, it, vi } from 'vitest'
import { publicApi } from '../../../lib/api'
import {
  fetchPublicInternshipVerification,
  fetchPublicStudentInternshipVerification,
} from './verification'

describe('public verification API', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches internship verification using the public endpoint', async () => {
    const response = { valid: true }
    const get = vi.spyOn(publicApi, 'get').mockResolvedValue({ data: response } as never)

    await expect(fetchPublicInternshipVerification('internship-1')).resolves.toBe(response)
    expect(get).toHaveBeenCalledWith('/public/internship/internship-1/verify')
  })

  it('fetches compulsory internship verification using the student endpoint', async () => {
    const response = { studentId: 'student-1', isValid: true }
    const get = vi.spyOn(publicApi, 'get').mockResolvedValue({ data: response } as never)

    await expect(fetchPublicStudentInternshipVerification('student-1')).resolves.toBe(response)
    expect(get).toHaveBeenCalledWith('/public/internship/student/student-1/verify')
  })
})
