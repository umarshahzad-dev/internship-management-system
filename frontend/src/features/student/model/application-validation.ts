interface NewCompanyValidationFields {
  name: string
  taxNumber: string
  city: string
  address: string
  industry: string
  contactEmail: string
}

interface SupervisorValidationFields {
  fullName: string
  title: string
  email: string
}

interface ValidateApplicationStepOneInput {
  companyMode: 'SELECT' | 'NEW'
  selectedCompanyId: string
  newCompany: NewCompanyValidationFields
  supervisor: SupervisorValidationFields
}

interface ValidateApplicationStepTwoInput {
  startDate: string
  endDate: string
  isDateWithinTerm: boolean
  isWorkingDaysValid: boolean
  scopes: string[]
}

interface ApplicationTermDateBounds {
  internshipStart?: string
  internshipEnd?: string
}

export function areApplicationDatesWithinTerm(
  startDate: string,
  endDate: string,
  term: ApplicationTermDateBounds | null | undefined,
): boolean {
  if (!startDate || !endDate || !term?.internshipStart || !term?.internshipEnd) {
    return true
  }
  return startDate >= term.internshipStart && endDate <= term.internshipEnd
}

export function isApplicationStepOneValid({
  companyMode,
  selectedCompanyId,
  newCompany,
  supervisor,
}: ValidateApplicationStepOneInput): boolean {
  return Boolean(
    (companyMode === 'SELECT'
      ? selectedCompanyId
      : newCompany.name.trim() &&
        newCompany.taxNumber.trim() &&
        newCompany.city.trim() &&
        newCompany.address.trim() &&
        newCompany.industry.trim() &&
        newCompany.contactEmail.trim()) &&
      supervisor.fullName.trim() &&
      supervisor.title.trim() &&
      supervisor.email.trim(),
  )
}

export function isApplicationStepTwoValid({
  startDate,
  endDate,
  isDateWithinTerm,
  isWorkingDaysValid,
  scopes,
}: ValidateApplicationStepTwoInput): boolean {
  return (
    Boolean(startDate && endDate && new Date(startDate) < new Date(endDate)) &&
    isDateWithinTerm &&
    isWorkingDaysValid &&
    scopes.length > 0
  )
}

export function areRequiredApplicationDocumentsUploaded(
  requiredDocumentTypeIds: string[],
  uploadedDocumentTypeIds: ReadonlySet<string>,
): boolean {
  return (
    requiredDocumentTypeIds.length === 0 ||
    requiredDocumentTypeIds.every((documentTypeId) => uploadedDocumentTypeIds.has(documentTypeId))
  )
}
