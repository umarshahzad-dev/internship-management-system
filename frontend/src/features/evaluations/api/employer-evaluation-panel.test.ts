import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import {
  requestEmployerEvaluationLink,
  submitManualEmployerEvaluation,
} from './employer-evaluation-panel'

describe('employer evaluation panel API', () => {
  afterEach(() => vi.restoreAllMocks())

  it('requests a fallback employer evaluation link through the Axios CSRF client', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({
      data: { token: 'eval-token-1' },
    } as never)

    await expect(requestEmployerEvaluationLink('internship-1')).resolves.toEqual({
      token: 'eval-token-1',
    })
    expect(post).toHaveBeenCalledWith(
      '/academic/evaluations/internship-1/resend-employer-link',
    )
  })

  it('submits manual employer evaluation through the Axios CSRF client', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: undefined } as never)
    const payload = {
      employerName: 'Ada Employer',
      grades: { attendance: { letter: 'A' } },
      comments: 'Great work',
      scannedPdfBase64: 'JVBERi0=',
    }

    await submitManualEmployerEvaluation('internship-1', payload)

    expect(post).toHaveBeenCalledWith(
      '/academic/evaluations/internship-1/manual-evaluation',
      payload,
    )
  })
})
