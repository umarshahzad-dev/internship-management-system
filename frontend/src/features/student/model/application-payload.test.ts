import { describe, expect, it } from 'vitest'
import { buildStudentApplicationDraftPayload } from './application-payload'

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
