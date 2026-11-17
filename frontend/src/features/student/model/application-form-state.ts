import type { StudentInternshipDetail } from '../types'

interface SupervisorFormState {
  fullName: string
  branch: string
  title: string
  email: string
}

export interface StudentApplicationFormState {
  companyId?: string
  supervisor?: SupervisorFormState
  startDate?: string
  endDate?: string
  scopes?: string[]
  scopeOtherNote?: string
  isRemote: boolean
  isPaidInternship: boolean
  isRevisionRequested: boolean
}

export function mapStudentInternshipToApplicationFormState(
  existingData: StudentInternshipDetail,
): StudentApplicationFormState {
  return {
    ...(existingData.company?.id ? { companyId: existingData.company.id } : {}),
    ...(existingData.supervisor
      ? {
          supervisor: {
            fullName: existingData.supervisor.fullName || '',
            branch: existingData.supervisor.branch || 'Yazılım',
            title: existingData.supervisor.title || '',
            email: existingData.supervisor.email || '',
          },
        }
      : {}),
    ...(existingData.startDate
      ? { startDate: new Date(existingData.startDate).toISOString().slice(0, 10) }
      : {}),
    ...(existingData.endDate
      ? { endDate: new Date(existingData.endDate).toISOString().slice(0, 10) }
      : {}),
    ...(existingData.scope ? { scopes: existingData.scope } : {}),
    ...(existingData.scopeOtherNote ? { scopeOtherNote: existingData.scopeOtherNote } : {}),
    isRemote: Boolean(existingData.isRemote),
    isPaidInternship: existingData.isPaidInternship !== false,
    isRevisionRequested: existingData.status === 'REVISION_REQUESTED',
  }
}
