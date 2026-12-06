import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import {
  downloadEvaluationDocument,
  fetchEvaluation,
  fetchEvaluations,
  finalizeEvaluation,
  requestEvaluationRevision,
  resendEmployerEvaluationLink,
  submitManualEvaluation,
} from './evaluations'
import type { EvaluationDetail } from './evaluations'

describe('academic evaluation API service', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches the list with the current status, page and limit parameters', async () => {
    const result = { items: [], total: 0, page: 1, limit: 15 }
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: result } as never)

    await expect(fetchEvaluations(undefined, 1, 15)).resolves.toBe(result)
    expect(get).toHaveBeenCalledWith('/academic/evaluations', {
      params: { status: undefined, page: 1, limit: 15 },
    })
  })

  it('fetches details and downloads documents with the existing URLs and blob option', async () => {
    const detail = { internship: { id: 'internship-1' } } as EvaluationDetail
    const blob = new Blob(['evaluation document'])
    const get = vi.spyOn(api, 'get')
      .mockResolvedValueOnce({ data: detail } as never)
      .mockResolvedValueOnce({ data: blob } as never)

    await expect(fetchEvaluation('internship-1')).resolves.toBe(detail)
    await expect(
      downloadEvaluationDocument('/student/files/document-1'),
    ).resolves.toBe(blob)

    expect(get).toHaveBeenNthCalledWith(1, '/academic/evaluations/internship-1')
    expect(get).toHaveBeenNthCalledWith(2, '/student/files/document-1', {
      responseType: 'blob',
    })
  })

  it('keeps finalize, revision, resend-link and manual-evaluation request payloads', async () => {
    const response = { success: true, message: 'Link sent' }
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: response } as never)

    await finalizeEvaluation('internship-1', 'PASS', undefined)
    await requestEvaluationRevision('internship-2', 'Please update the logbook.')
    await expect(resendEmployerEvaluationLink('internship-3')).resolves.toBe(response)
    await submitManualEvaluation('internship-4', {
      employerName: 'Supervisor Name',
      grades: { attendance: { letter: 'A' } },
      scannedPdfBase64: undefined,
    })

    expect(post).toHaveBeenNthCalledWith(
      1,
      '/academic/evaluations/internship-1/finalize',
      { result: 'PASS', note: undefined },
    )
    expect(post).toHaveBeenNthCalledWith(
      2,
      '/academic/evaluations/internship-2/request-revision',
      { reason: 'Please update the logbook.' },
    )
    expect(post).toHaveBeenNthCalledWith(
      3,
      '/academic/evaluations/internship-3/resend-employer-link',
    )
    expect(post).toHaveBeenNthCalledWith(
      4,
      '/academic/evaluations/internship-4/manual-evaluation',
      {
        employerName: 'Supervisor Name',
        grades: { attendance: { letter: 'A' } },
        scannedPdfBase64: undefined,
      },
    )
  })
})
