import { describe, expect, it } from 'vitest'
import {
  buildFilledStudentApplicationDraftPayload,
  buildStudentApplicationDraftPayload,
} from './application-payload'

const supervisor = { fullName: 'Ada Yılmaz', branch: 'Yazılım', title: 'Engineer', email: 'ada@example.com' }
const newCompany = {
  name: 'Example Ltd.',
  taxNumber: '1234567890',
  sgkNumber: '',
  city: 'Konya',
  address: 'Campus Road',
  industry: 'Software',
  phone: '',
  fax: '',
  website: '',
  contactEmail: 'contact@example.com',
}

describe('buildStudentApplicationDraftPayload', () => {
  it('keeps the selected-company payload and includes a null note when OTHER is absent', () => {
    expect(buildStudentApplicationDraftPayload({
      supervisor,
      startDate: '2026-07-01',
      endDate: '2026-07-30',
      scopes: ['SOFTWARE'],
      scopeOtherNote: 'unused note',
      isRemote: false,
      companyMode: 'SELECT',
      selectedCompanyId: 'company-1',
      newCompany,
    })).toEqual({
      supervisor,
      startDate: '2026-07-01',
      endDate: '2026-07-30',
      scope: ['SOFTWARE'],
      scopeOtherNote: null,
      isRemote: false,
      companyId: 'company-1',
    })
  })

  it('keeps the new-company payload and OTHER note', () => {
    expect(buildStudentApplicationDraftPayload({
      supervisor,
      startDate: '2026-07-01',
      endDate: '2026-07-30',
      scopes: ['OTHER'],
      scopeOtherNote: 'Research',
      isRemote: true,
      companyMode: 'NEW',
      selectedCompanyId: 'unused-company-id',
      newCompany,
    })).toEqual({
      supervisor,
      startDate: '2026-07-01',
      endDate: '2026-07-30',
      scope: ['OTHER'],
      scopeOtherNote: 'Research',
      isRemote: true,
      newCompany,
    })
  })
})

describe('buildFilledStudentApplicationDraftPayload', () => {
  it('keeps base flags and omits empty optional values', () => {
    expect(buildFilledStudentApplicationDraftPayload({
      supervisor: { fullName: '', branch: 'Yazılım', title: '', email: '' },
      startDate: '',
      endDate: '',
      scopes: [],
      scopeOtherNote: '',
      isRemote: false,
      isPaidInternship: true,
      companyMode: 'SELECT',
      selectedCompanyId: '',
      newCompany,
    })).toEqual({ isRemote: false, isPaidInternship: true })
  })

  it('preserves partial supervisor, date, scope, and selected-company fields', () => {
    const partialSupervisor = { fullName: 'Ada', branch: '', title: '', email: '' }
    const scopes = ['SOFTWARE', 'OTHER']
    const payload = buildFilledStudentApplicationDraftPayload({
      supervisor: partialSupervisor,
      startDate: '2026-07-01',
      endDate: '',
      scopes,
      scopeOtherNote: '',
      isRemote: true,
      isPaidInternship: false,
      companyMode: 'SELECT',
      selectedCompanyId: 'company-1',
      newCompany,
    })

    expect(payload).toEqual({
      isRemote: true,
      isPaidInternship: false,
      supervisor: partialSupervisor,
      startDate: '2026-07-01',
      scope: scopes,
      companyId: 'company-1',
    })
    expect(payload.supervisor).toBe(partialSupervisor)
    expect(payload.scope).toBe(scopes)
  })

  it('includes a new company only when both name and tax number are filled', () => {
    const partialCompany = { ...newCompany, name: 'Example Ltd.', taxNumber: '' }
    const baseInput = {
      supervisor: { fullName: '', branch: '', title: '', email: '' },
      startDate: '',
      endDate: '',
      scopes: [],
      scopeOtherNote: '',
      isRemote: false,
      isPaidInternship: true,
      companyMode: 'NEW' as const,
      selectedCompanyId: 'unused-company-id',
    }

    expect(buildFilledStudentApplicationDraftPayload({ ...baseInput, newCompany: partialCompany }))
      .not.toHaveProperty('newCompany')
    expect(buildFilledStudentApplicationDraftPayload({ ...baseInput, newCompany }))
      .toHaveProperty('newCompany', newCompany)
  })

  it('includes the OTHER scope note only when it is nonempty', () => {
    const baseInput = {
      supervisor: { fullName: '', branch: '', title: '', email: '' },
      startDate: '',
      endDate: '',
      scopes: ['OTHER'],
      isRemote: false,
      isPaidInternship: true,
      companyMode: 'SELECT' as const,
      selectedCompanyId: '',
      newCompany,
    }

    expect(buildFilledStudentApplicationDraftPayload({ ...baseInput, scopeOtherNote: '' }))
      .not.toHaveProperty('scopeOtherNote')
    expect(buildFilledStudentApplicationDraftPayload({ ...baseInput, scopeOtherNote: 'Research' }))
      .toHaveProperty('scopeOtherNote', 'Research')
  })
})
