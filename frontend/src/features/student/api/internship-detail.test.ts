import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import {
  fetchStudentInternshipDetail,
  fetchStudentInternshipDocument,
  getStudentInternshipDocumentEndpoint,
  resendStudentEmployerLink,
  withdrawStudentInternship,
} from './internship-detail'

describe('student internship detail API', () => {
  afterEach(() => vi.restoreAllMocks())

  it('builds the existing internship document routes', () => {
    expect(getStudentInternshipDocumentEndpoint('internship-1', 'basvuru-formu')).toBe(
      '/student/internships/internship-1/documents/basvuru-formu',
    )
    expect(getStudentInternshipDocumentEndpoint('internship-1', 'zorunlu-staj-belgesi')).toBe(
      '/student/internships/internship-1/documents/zorunlu-staj-belgesi',
    )
    expect(getStudentInternshipDocumentEndpoint('internship-1', 'staj-defteri')).toBe(
      '/student/internships/internship-1/documents/staj-defteri',
    )
    expect(getStudentInternshipDocumentEndpoint('internship-1', 'sicil-fisi')).toBe(
      '/student/internships/internship-1/documents/sicil-fisi',
    )
  })

  it('fetches the current internship detail response', async () => {
    const detail = { id: 'internship-1', status: 'ONGOING' }
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: detail } as never)

    await expect(fetchStudentInternshipDetail('internship-1')).resolves.toBe(detail)
    expect(get).toHaveBeenCalledWith('/student/internships/internship-1')
  })

  it('withdraws using the existing POST endpoint without a request body', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)

    await withdrawStudentInternship('internship-1')

    expect(post).toHaveBeenCalledWith('/student/internships/internship-1/withdraw')
  })

  it('resends the employer link using the existing POST endpoint without a body', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)

    await resendStudentEmployerLink('internship-1')

    expect(post).toHaveBeenCalledWith('/student/internships/internship-1/resend-employer-link')
  })

  it('retrieves document content as a blob using the provided endpoint', async () => {
    const blob = new Blob(['pdf'], { type: 'application/pdf' })
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: blob } as never)

    await expect(fetchStudentInternshipDocument('/student/internships/internship-1/documents/application')).resolves.toBe(blob)
    expect(get).toHaveBeenCalledWith('/student/internships/internship-1/documents/application', {
      responseType: 'blob',
    })
  })
})
