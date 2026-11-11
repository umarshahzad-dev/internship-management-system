interface SupervisorDraftDetails {
  fullName: string
  branch: string
  title: string
  email: string
}

interface NewCompanyDraftDetails {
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
