import { afterEach, describe, expect, it, vi } from 'vitest'
import { publicApi } from '../../../lib/api'
import {
  fetchPublicInternshipVerification,
  fetchPublicStudentInternshipVerification,
} from './verification'

describe('public verification API', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches internship verification using the public endpoint', async () => {
    const response = {
      valid: true,
      university: 'Konya Teknik Üniversitesi',
      faculty: 'Faculty',
      department: 'Department',
      student: { name: 'A**** Y****', number: '123' },
      internship: { company: 'Example Company', startDate: '2026-07-01', endDate: '2026-07-30' },
      audit: {
        uuid: 'internship-1',
        studentDeclarationAt: null,
        employerApprovalAt: null,
        commissionApprovalAt: null,
        finalizationAt: null,
      },
    }
    const get = vi.spyOn(publicApi, 'get').mockResolvedValue({ data: response } as never)

    await expect(fetchPublicInternshipVerification('internship-1')).resolves.toEqual(response)
    expect(get).toHaveBeenCalledWith('/public/internship/internship-1/verify')
  })

  it('normalizes the legacy flat verification response with the same fallbacks', async () => {
    const response = {
      internshipId: 'internship-legacy',
      studentName: 'A**** Y****',
      studentNumber: '123',
      companyName: 'Example Company',
      status: 'COMPLETED',
      startDate: '2026-07-01',
      endDate: '2026-07-30',
      employerApprovalTimestamp: '2026-07-20T10:00:00.000Z',
      commissionApprovalTimestamp: null,
      employerLogsApprovedAt: '2026-08-01T10:00:00.000Z',
      isValid: true,
    }
    vi.spyOn(publicApi, 'get').mockResolvedValue({ data: response } as never)

    await expect(fetchPublicInternshipVerification('internship-legacy')).resolves.toEqual({
      valid: true,
      university: 'Konya Teknik Üniversitesi',
      faculty: 'Mühendislik ve Doğa Bilimleri Fakültesi',
      department: 'Bölüm Başkanlığı',
      student: { name: 'A**** Y****', number: '123' },
      internship: { company: 'Example Company', startDate: '2026-07-01', endDate: '2026-07-30' },
      audit: {
        uuid: 'internship-legacy',
        studentDeclarationAt: null,
        employerApprovalAt: '2026-07-20T10:00:00.000Z',
        commissionApprovalAt: null,
        finalizationAt: '2026-08-01T10:00:00.000Z',
      },
    })
  })

  it('fetches compulsory internship verification using the student endpoint', async () => {
    const response = { studentId: 'student-1', isValid: true }
    const get = vi.spyOn(publicApi, 'get').mockResolvedValue({ data: response } as never)

    await expect(fetchPublicStudentInternshipVerification('student-1')).resolves.toBe(response)
    expect(get).toHaveBeenCalledWith('/public/internship/student/student-1/verify')
  })
})
