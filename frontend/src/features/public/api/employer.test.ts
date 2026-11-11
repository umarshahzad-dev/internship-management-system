import { afterEach, describe, expect, it, vi } from 'vitest'
import { publicApi } from '../../../lib/api'
import {
  approveEmployerInternship,
  fetchEmployerDailyLogs,
  fetchEmployerEvaluationContext,
  submitEmployerEvaluation,
} from './employer'

describe('public employer API', () => {
  afterEach(() => vi.restoreAllMocks())

  it('loads employer evaluation context with the existing token query parameter', async () => {
    const context = { valid: true, internshipId: 'internship-1' }
    const get = vi.spyOn(publicApi, 'get').mockResolvedValue({ data: context } as never)

    await expect(fetchEmployerEvaluationContext('token-1')).resolves.toBe(context)
    expect(get).toHaveBeenCalledWith('/employer-evaluation/validate', { params: { token: 'token-1' } })
  })

  it('loads employer daily logs with the existing token query parameter', async () => {
    const logs = [{ logDate: '2026-07-01', content: 'Day 1' }]
    const get = vi.spyOn(publicApi, 'get').mockResolvedValue({ data: logs } as never)

    await expect(fetchEmployerDailyLogs('token-1')).resolves.toBe(logs)
    expect(get).toHaveBeenCalledWith('/employer-evaluation/daily-logs', { params: { token: 'token-1' } })
  })

  it('submits the existing employer evaluation payload unchanged', async () => {
    const result = { submittedAt: '2026-07-31T12:00:00Z' }
    const post = vi.spyOn(publicApi, 'post').mockResolvedValue({ data: result } as never)
    const payload = { token: 'token-1', employerName: 'Acme Ltd', grades: { quality: 'A' }, comments: null }

    await expect(submitEmployerEvaluation(payload)).resolves.toBe(result)
    expect(post).toHaveBeenCalledWith('/employer-evaluation/submit', payload)
  })

  it('approves the internship with the existing token and optional fields', async () => {
    const post = vi.spyOn(publicApi, 'post').mockResolvedValue({ data: {} } as never)
    const payload = { token: 'token-1', sgkNumber: undefined, iban: 'TR00' }

    await approveEmployerInternship(payload)

    expect(post).toHaveBeenCalledWith('/public/internship/employer-approve', payload)
  })
})
