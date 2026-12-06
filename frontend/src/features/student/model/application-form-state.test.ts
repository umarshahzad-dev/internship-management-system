import { describe, expect, it } from 'vitest'
import type { StudentInternshipDetail } from '../types'
import { mapStudentInternshipToApplicationFormState } from './application-form-state'

function makeInternship(overrides: Partial<StudentInternshipDetail> = {}): StudentInternshipDetail {
  return {
    id: 'internship-1',
    status: 'DRAFT',
    startDate: '2026-06-01T00:00:00.000Z',
    endDate: '2026-06-10T00:00:00.000Z',
    isRemote: false,
    isPaidInternship: true,
    scope: ['SOFTWARE'],
    scopeOtherNote: null,
    totalWorkingDays: 8,
    academicNote: null,
    academicFinalizedAt: null,
    company: {
      id: 'company-1',
      name: 'Example Ltd',
      isVerified: true,
      taxNumber: '1234567890',
      city: 'Konya',
      address: 'Meram',
      industry: 'Software',
      contactEmail: 'hr@example.test',
      contactPhone: null,
      website: null,
    },
    supervisor: {
      fullName: 'Ada Supervisor',
      branch: 'Yazılım',
      title: 'Engineer',
      email: 'supervisor@example.test',
    },
    documents: [],
    statusHistory: [],
    employerEvaluation: null,
    employerEvaluationStatus: null,
    employerTokenExpiresAt: null,
    ...overrides,
  }
}

describe('mapStudentInternshipToApplicationFormState', () => {
  it('maps persisted application details into the wizard fields', () => {
    expect(mapStudentInternshipToApplicationFormState(makeInternship())).toEqual({
      companyId: 'company-1',
      supervisor: {
        fullName: 'Ada Supervisor',
        branch: 'Yazılım',
        title: 'Engineer',
        email: 'supervisor@example.test',
      },
      startDate: '2026-06-01',
      endDate: '2026-06-10',
      scopes: ['SOFTWARE'],
      isRemote: false,
      isPaidInternship: true,
      isRevisionRequested: false,
    })
  })

  it('preserves the existing fallbacks and revision status behavior', () => {
    const internship = makeInternship({
      status: 'REVISION_REQUESTED',
      startDate: '',
      endDate: '',
      isRemote: true,
      isPaidInternship: false,
      scope: [],
      scopeOtherNote: '',
      supervisor: {
        fullName: '',
        branch: '',
        title: '',
        email: '',
      },
    })

    expect(mapStudentInternshipToApplicationFormState(internship)).toEqual({
      companyId: 'company-1',
      supervisor: { fullName: '', branch: 'Yazılım', title: '', email: '' },
      scopes: [],
      isRemote: true,
      isPaidInternship: false,
      isRevisionRequested: true,
    })
  })
})
