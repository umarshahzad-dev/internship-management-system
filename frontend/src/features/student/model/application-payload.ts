interface SupervisorDraftDetails {
  fullName: string
  branch: string
  title: string
  email: string
}

export interface NewCompanyDraftDetails {
  name: string
  taxNumber: string
  sgkNumber: string
  city: string
  address: string
  industry: string
  phone: string
  fax: string
  website: string
  contactEmail: string
}

interface BuildStudentApplicationDraftPayloadInput {
  supervisor: SupervisorDraftDetails
  startDate: string
  endDate: string
  scopes: string[]
  scopeOtherNote: string
  isRemote: boolean
  companyMode: 'SELECT' | 'NEW'
  selectedCompanyId: string
  newCompany: NewCompanyDraftDetails
}

interface BuildFilledStudentApplicationDraftPayloadInput extends BuildStudentApplicationDraftPayloadInput {
  isPaidInternship: boolean
}

export function buildFilledStudentApplicationDraftPayload({
  supervisor,
  startDate,
  endDate,
  scopes,
  scopeOtherNote,
  isRemote,
  isPaidInternship,
  companyMode,
  selectedCompanyId,
  newCompany,
}: BuildFilledStudentApplicationDraftPayloadInput): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    isRemote,
    isPaidInternship,
  }

  if (supervisor.fullName || supervisor.email) {
    payload.supervisor = supervisor
  }
  if (startDate) payload.startDate = startDate
  if (endDate) payload.endDate = endDate
  if (scopes.length > 0) {
    payload.scope = scopes
    if (scopes.includes('OTHER') && scopeOtherNote) {
      payload.scopeOtherNote = scopeOtherNote
    }
  }
  if (companyMode === 'SELECT' && selectedCompanyId) {
    payload.companyId = selectedCompanyId
  } else if (companyMode === 'NEW' && newCompany.name && newCompany.taxNumber) {
    payload.newCompany = newCompany
  }

  return payload
}

export function buildStudentApplicationDraftPayload({
  supervisor,
  startDate,
  endDate,
  scopes,
  scopeOtherNote,
  isRemote,
  companyMode,
  selectedCompanyId,
  newCompany,
}: BuildStudentApplicationDraftPayloadInput): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    supervisor,
    startDate,
    endDate,
    scope: scopes,
    scopeOtherNote: scopes.includes('OTHER') ? scopeOtherNote : null,
    isRemote,
  }

  if (companyMode === 'SELECT') {
    payload.companyId = selectedCompanyId
  } else {
    payload.newCompany = newCompany
  }

  return payload
}
