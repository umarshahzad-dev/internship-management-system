import { publicApi } from '../../../lib/api'

export interface PublicVerificationResponse {
  valid: boolean
  university: string
  faculty: string
  department: string
  student: {
    name: string
    number: string
  }
  internship: {
    company: string
    startDate: string
    endDate: string
  }
  audit: {
    uuid: string
    studentDeclarationAt: string | null
    employerApprovalAt: string | null
    commissionApprovalAt: string | null
    finalizationAt: string | null
  }
}

export interface PublicVerificationPayload {
  valid?: boolean
  isValid?: boolean
  university?: string | null
  faculty?: string | null
  department?: string | null
  student?: Partial<PublicVerificationResponse['student']> | null
  studentName?: string | null
  studentNumber?: string | null
  internship?: Partial<PublicVerificationResponse['internship']> | null
  companyName?: string | null
  startDate?: string | null
  endDate?: string | null
  audit?: Partial<PublicVerificationResponse['audit']> | null
  internshipId?: string | null
  employerApprovalTimestamp?: string | null
  commissionApprovalTimestamp?: string | null
  employerLogsApprovedAt?: string | null
}

export function normalizePublicVerificationResponse(
  payload: PublicVerificationPayload,
): PublicVerificationResponse {
  const audit = payload.audit ?? {
    uuid: payload.internshipId ?? '',
    studentDeclarationAt: null,
    employerApprovalAt: payload.employerApprovalTimestamp ?? null,
    commissionApprovalAt: payload.commissionApprovalTimestamp ?? null,
    finalizationAt: payload.employerLogsApprovedAt ?? null,
  }

  return {
    valid: payload.valid ?? payload.isValid ?? false,
    university: payload.university ?? 'Konya Teknik Üniversitesi',
    faculty: payload.faculty ?? 'Mühendislik ve Doğa Bilimleri Fakültesi',
    department: payload.department ?? 'Bölüm Başkanlığı',
    student: {
      name: payload.student?.name ?? payload.studentName ?? '',
      number: payload.student?.number ?? payload.studentNumber ?? '',
    },
    internship: {
      company: payload.internship?.company ?? payload.companyName ?? '',
      startDate: payload.internship?.startDate ?? payload.startDate ?? '',
      endDate: payload.internship?.endDate ?? payload.endDate ?? '',
    },
    audit: {
      uuid: audit.uuid ?? '',
      studentDeclarationAt: audit.studentDeclarationAt ?? null,
      employerApprovalAt: audit.employerApprovalAt ?? null,
      commissionApprovalAt: audit.commissionApprovalAt ?? null,
      finalizationAt: audit.finalizationAt ?? null,
    },
  }
}

export interface PublicZorunluStajVerificationResponse {
  studentId: string
  studentName: string
  studentNumber: string | null
  department: string
  departmentId: string | null
  university: string
  universityName: string
  faculty: string
  isValid: boolean
}

export async function fetchPublicInternshipVerification(internshipId: string): Promise<PublicVerificationResponse> {
  const { data } = await publicApi.get<PublicVerificationPayload>(`/public/internship/${internshipId}/verify`)
  return normalizePublicVerificationResponse(data)
}

export async function fetchPublicStudentInternshipVerification(studentId: string): Promise<PublicZorunluStajVerificationResponse> {
  const { data } = await publicApi.get<PublicZorunluStajVerificationResponse>(
    `/public/internship/student/${studentId}/verify`,
  )
  return data
}
