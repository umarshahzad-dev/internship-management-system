import type { CompanyListItem } from '../api/internships'
import type { InternshipListItem } from '../internship.types'

export function enrichInternshipCompanyNames(
  internships: InternshipListItem[],
  companies: CompanyListItem[],
): InternshipListItem[] {
  return internships.map((internship) => ({
    ...internship,
    companyName:
      internship.companyName ??
      companies.find((company) => company.id === internship.companyId)?.name,
  }))
}
