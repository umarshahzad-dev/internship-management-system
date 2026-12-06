import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import {
  calculateWorkingDays,
  createDailyLog,
  fetchCompanies,
  fetchDailyLogs,
  fetchEmployerEvaluation,
  fetchFinalGrade,
  fetchInternship,
  fetchInternshipDocuments,
  fetchInternships,
  fetchRequiredDocumentTypes,
  postInternshipAction,
  updateDailyLog,
} from './internships'

describe('internships API service', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches internship rows with the optional department header and unwraps results', async () => {
    const rows = [{ id: 'internship-1', status: 'ONGOING' }]
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { items: rows } } as never)

    await expect(fetchInternships('department-1')).resolves.toEqual(rows)
    expect(get).toHaveBeenCalledWith('/internships', { headers: { 'X-Department-Id': 'department-1' } })
  })

  it('fetches companies and unwraps the current response shape', async () => {
    const companies = [{ id: 'company-1', name: 'Company' }]
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: companies } as never)

    await expect(fetchCompanies()).resolves.toEqual(companies)
    expect(get).toHaveBeenCalledWith('/companies')
  })

  it('fetches the internship detail and daily-log/document lists', async () => {
    const detail = { id: 'internship-1', status: 'ONGOING' }
    const logs = [{ id: 'log-1', internshipId: 'internship-1', logDate: '2026-07-01', content: 'work' }]
    const documents = [{ id: 'document-1', status: 'ACCEPTED' }]
    const get = vi.spyOn(api, 'get')
      .mockResolvedValueOnce({ data: detail } as never)
      .mockResolvedValueOnce({ data: logs } as never)
      .mockResolvedValueOnce({ data: documents } as never)

    await expect(fetchInternship('internship-1')).resolves.toBe(detail)
    await expect(fetchDailyLogs('internship-1')).resolves.toBe(logs)
    await expect(fetchInternshipDocuments('internship-1')).resolves.toBe(documents)
    expect(get).toHaveBeenNthCalledWith(1, '/internships/internship-1')
    expect(get).toHaveBeenNthCalledWith(2, '/internships/internship-1/daily-logs')
    expect(get).toHaveBeenNthCalledWith(3, '/internships/internship-1/documents')
  })

  it('fetches and unwraps required document types', async () => {
    const types = [{ id: 'type-1', name: 'Required', isRequired: true }]
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { items: types } } as never)

    await expect(fetchRequiredDocumentTypes()).resolves.toEqual(types)
    expect(get).toHaveBeenCalledWith('/document-types')
  })

  it('fetches employer evaluation and final grade from their existing paths', async () => {
    const evaluation = { employerName: 'Company', method: 'TOKEN', grades: {}, comments: null, submittedAt: '2026-07-01' }
    const grade = { employerScore: 80, academicScore: 90, finalScore: 85, letterGrade: 'BA' }
    const get = vi.spyOn(api, 'get')
      .mockResolvedValueOnce({ data: evaluation } as never)
      .mockResolvedValueOnce({ data: grade } as never)

    await expect(fetchEmployerEvaluation('internship-1')).resolves.toBe(evaluation)
    await expect(fetchFinalGrade('internship-1')).resolves.toBe(grade)
    expect(get).toHaveBeenNthCalledWith(1, '/internships/internship-1/employer-evaluation')
    expect(get).toHaveBeenNthCalledWith(2, '/internships/internship-1/grade')
  })

  it('creates and updates daily logs with the existing method and payload', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: {} } as never)
    const createPayload = { logDate: '2026-07-01', content: 'Work' }
    const updatePayload = { content: 'Updated work' }

    await createDailyLog('internship-1', createPayload)
    await updateDailyLog('log-1', updatePayload)

    expect(post).toHaveBeenCalledWith('/internships/internship-1/daily-logs', createPayload)
    expect(patch).toHaveBeenCalledWith('/daily-logs/log-1', updatePayload)
  })

  it('posts each existing action with its optional body argument', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)
    const payload = { reason: 'reviewed' }

    await postInternshipAction('internship-1', 'submit')
    await postInternshipAction('internship-1', 'request-revision', payload)

    expect(post).toHaveBeenNthCalledWith(1, '/internships/internship-1/submit', undefined)
    expect(post).toHaveBeenNthCalledWith(2, '/internships/internship-1/request-revision', payload)
  })

  it('calculates the existing working-day request with Saturdays excluded', async () => {
    const result = { totalDays: 12 }
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: result } as never)
    const range = { startDate: '2026-07-01', endDate: '2026-07-16' }

    await expect(calculateWorkingDays(range)).resolves.toBe(result)
    expect(post).toHaveBeenCalledWith('/holidays/calculate-working-days', {
      ...range,
      includeSaturdays: false,
    })
  })
})
