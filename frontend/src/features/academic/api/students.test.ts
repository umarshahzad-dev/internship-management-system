import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { fetchAcademicStudentHistory, fetchAcademicStudents } from './students'

describe('academic students API', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches the roster with normalized search and existing filters', async () => {
    const result = { items: [], total: 0, page: 2, limit: 15 }
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: result } as never)

    await expect(fetchAcademicStudents('  Ada  ', '', 2, 15)).resolves.toBe(result)
    expect(get).toHaveBeenCalledWith('/academic/students', {
      params: { search: 'Ada', status: undefined, page: 2, limit: 15 },
    })
  })

  it('fetches student history using the selected student path', async () => {
    const result = { student: { id: 'student-1' }, internships: [] }
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: result } as never)

    await expect(fetchAcademicStudentHistory('student-1')).resolves.toBe(result)
    expect(get).toHaveBeenCalledWith('/academic/students/student-1/history')
  })
})
