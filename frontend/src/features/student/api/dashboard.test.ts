import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { fetchStudentCalendar, fetchStudentDashboard } from './dashboard'

describe('student dashboard API service', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches the existing student dashboard response', async () => {
    const dashboard = { activeInternship: null, history: [], announcements: [] }
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: dashboard } as never)

    await expect(fetchStudentDashboard()).resolves.toBe(dashboard)
    expect(get).toHaveBeenCalledWith('/student/dashboard')
  })

  it('fetches the existing student calendar response', async () => {
    const calendar = { terms: [], holidays: [], activeWindow: null }
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: calendar } as never)

    await expect(fetchStudentCalendar()).resolves.toBe(calendar)
    expect(get).toHaveBeenCalledWith('/student/calendar')
  })
})
