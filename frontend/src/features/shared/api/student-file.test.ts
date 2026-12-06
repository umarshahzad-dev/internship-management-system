import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { fetchStudentFile } from './student-file'

describe('student file API', () => {
  afterEach(() => vi.restoreAllMocks())

  it.each([
    ['academic', '/academic/students/student-1/file'],
    ['admin-staff', '/admin-staff/students/student-1/file'],
  ] as const)('fetches the existing %s audience endpoint', async (audience, endpoint) => {
    const result = { student: { id: 'student-1' }, internships: [] }
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: result } as never)

    await expect(fetchStudentFile(audience, 'student-1')).resolves.toBe(result)
    expect(get).toHaveBeenCalledWith(endpoint)
  })
})
