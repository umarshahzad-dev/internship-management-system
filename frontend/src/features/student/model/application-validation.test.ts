import { describe, expect, it } from 'vitest'
import {
  areApplicationDatesWithinTerm,
  areRequiredApplicationDocumentsUploaded,
  isApplicationStepOneValid,
  isApplicationStepTwoValid,
} from './application-validation'

const company = {
  name: 'Example Company',
  taxNumber: '1234567890',
  city: 'Konya',
  address: 'Teknokent',
  industry: 'Software',
  contactEmail: 'internship@example.test',
}

const supervisor = {
  fullName: 'Ada Yılmaz',
  title: 'Engineer',
  email: 'ada@example.test',
}

describe('application validation', () => {
  it('keeps the current missing-bound and inclusive term date behavior', () => {
    const term = { internshipStart: '2026-06-01', internshipEnd: '2026-09-01' }

    expect(areApplicationDatesWithinTerm('', '', term)).toBe(true)
    expect(areApplicationDatesWithinTerm('2026-07-01', '2026-08-31', term)).toBe(true)
    expect(areApplicationDatesWithinTerm(term.internshipStart, term.internshipEnd, term)).toBe(true)
    expect(areApplicationDatesWithinTerm('2026-05-31', '2026-08-31', term)).toBe(false)
    expect(areApplicationDatesWithinTerm('2026-07-01', '2026-09-02', term)).toBe(false)
    expect(areApplicationDatesWithinTerm('2026-07-01', '2026-08-31', null)).toBe(true)
  })

  it('requires an existing company selection and the current supervisor fields', () => {
    expect(isApplicationStepOneValid({
      companyMode: 'SELECT',
      selectedCompanyId: 'company-1',
      newCompany: { ...company, name: '' },
      supervisor,
    })).toBe(true)

    expect(isApplicationStepOneValid({
      companyMode: 'SELECT',
      selectedCompanyId: '',
      newCompany: company,
      supervisor,
    })).toBe(false)
  })

  it('requires the existing non-empty fields when registering a new company', () => {
    expect(isApplicationStepOneValid({
      companyMode: 'NEW',
      selectedCompanyId: 'company-ignored',
      newCompany: company,
      supervisor,
    })).toBe(true)

    expect(isApplicationStepOneValid({
      companyMode: 'NEW',
      selectedCompanyId: '',
      newCompany: { ...company, contactEmail: '   ' },
      supervisor,
    })).toBe(false)
  })

  it('requires valid increasing dates, term bounds, working-day limits, and at least one scope', () => {
    const valid = {
      startDate: '2026-07-01',
      endDate: '2026-08-31',
      isDateWithinTerm: true,
      isWorkingDaysValid: true,
      scopes: ['SOFTWARE'],
    }

    expect(isApplicationStepTwoValid(valid)).toBe(true)
    expect(isApplicationStepTwoValid({ ...valid, endDate: valid.startDate })).toBe(false)
    expect(isApplicationStepTwoValid({ ...valid, isDateWithinTerm: false })).toBe(false)
    expect(isApplicationStepTwoValid({ ...valid, isWorkingDaysValid: false })).toBe(false)
    expect(isApplicationStepTwoValid({ ...valid, scopes: [] })).toBe(false)
  })

  it('keeps the no-required-documents success case and requires every configured document', () => {
    expect(areRequiredApplicationDocumentsUploaded([], new Set())).toBe(true)
    expect(areRequiredApplicationDocumentsUploaded(['acceptance', 'insurance'], new Set(['acceptance'])))
      .toBe(false)
    expect(areRequiredApplicationDocumentsUploaded(['acceptance'], new Set(['acceptance'])))
      .toBe(true)
  })
})
