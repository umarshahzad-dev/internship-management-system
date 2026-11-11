import { afterEach, describe, expect, it, vi } from 'vitest'
import { requestEmployerEvaluationLink, submitManualEmployerEvaluation } from './employer-evaluation-panel'

describe('academic employer evaluation panel transport', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('requests an employer link using the existing same-origin endpoint', async () => {
    const response = { ok: true, json: vi.fn().mockResolvedValue({ link: '/employer/evaluate/token' }) }
    const fetchMock = vi.fn().mockResolvedValue(response)
    vi.stubGlobal('fetch', fetchMock)

    await expect(requestEmployerEvaluationLink('internship-1')).resolves.toEqual({
      link: '/employer/evaluate/token',
    })
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/academic/evaluations/internship-1/resend-employer-link',
      { method: 'POST' },
    )
  })

  it('posts the existing manual evaluation JSON and preserves its error message', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true })
    vi.stubGlobal('fetch', fetchMock)
    const payload = {
      employerName: 'Acme Ltd',
      grades: { quality: { letter: 'A' } },
      comments: undefined,
      scannedPdfBase64: 'cGRm',
    }

    await expect(submitManualEmployerEvaluation('internship-1', payload)).resolves.toBeUndefined()
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/academic/evaluations/internship-1/manual-evaluation',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
    )

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }))
    await expect(submitManualEmployerEvaluation('internship-1', payload)).rejects.toThrow(
      'Değerlendirme kaydedilemedi',
    )
  })
})
