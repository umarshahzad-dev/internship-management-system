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
  const { data } = await publicApi.get<PublicVerificationResponse>(`/public/internship/${internshipId}/verify`)
  return data
}

export async function fetchPublicStudentInternshipVerification(studentId: string): Promise<PublicZorunluStajVerificationResponse> {
  const { data } = await publicApi.get<PublicZorunluStajVerificationResponse>(
    `/public/internship/student/${studentId}/verify`,
  )
  return data
}
