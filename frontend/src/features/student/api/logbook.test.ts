import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import {
  createStudentDailyLog,
  fetchStudentExpectedWorkingDays,
  getStudentDailyLogAttachmentUrl,
  submitStudentLogbook,
  updateStudentDailyLog,
} from './logbook'

describe('student logbook API service', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches expected working days from the existing student daily-log endpoint', async () => {
    const days = [{ date: '2026-07-01', status: 'PENDING' }]
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: days } as never)

    await expect(fetchStudentExpectedWorkingDays('internship-1')).resolves.toEqual(days)
    expect(get).toHaveBeenCalledWith('/student/internships/internship-1/daily-logs')
  })

  it('creates a daily log with the existing multipart body and header', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)
    const formData = new FormData()
    formData.append('date', '2026-07-01')
    formData.append('content', 'Existing content')

    await createStudentDailyLog('internship-1', formData)

    expect(post).toHaveBeenCalledWith('/student/internships/internship-1/daily-logs', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  })

  it('updates a daily log using the existing student endpoint and multipart options', async () => {
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: {} } as never)
    const formData = new FormData()
    formData.append('date', '2026-07-01')
    formData.append('content', 'Revised content')

    await updateStudentDailyLog('log-1', formData)

    expect(patch).toHaveBeenCalledWith('/student/daily-logs/log-1', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  })

  it('submits the current logbook endpoint without a request body', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { status: 'PENDING_EVALUATION' } } as never)

    await expect(submitStudentLogbook('internship-1')).resolves.toEqual({ status: 'PENDING_EVALUATION' })
    expect(post).toHaveBeenCalledWith('/student/internships/internship-1/submit-logbook')
  })

  it('returns the current daily-log attachment fallback URL', () => {
    expect(getStudentDailyLogAttachmentUrl('log-1')).toBe('/api/v1/daily-logs/log-1/attachment')
    expect(getStudentDailyLogAttachmentUrl(null)).toBe('/api/v1/daily-logs/null/attachment')
  })
})
