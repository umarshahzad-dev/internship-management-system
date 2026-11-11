import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { fetchInternshipGrade, submitAcademicScore } from './scoring'

describe('academic scoring API service', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches the current internship grade', async () => {
    const grade = { total: 87 }
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: grade } as never)

    await expect(fetchInternshipGrade('internship-1')).resolves.toBe(grade)
    expect(get).toHaveBeenCalledWith('/internships/internship-1/grade')
  })

  it('submits the existing score fields to the internship endpoint', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)

    await submitAcademicScore('internship-1', 90, 85)

    expect(post).toHaveBeenCalledWith('/internships/internship-1/academic-score', {
      logQuality: 90,
      reportQuality: 85,
    })
  })
})
