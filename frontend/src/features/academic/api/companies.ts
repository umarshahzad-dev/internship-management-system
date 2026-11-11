import { api } from '../../../lib/api'

export interface AcademicCompanyItem {
  id: string
  name: string
  taxNumber: string
  sgkNumber: string | null
  city: string
}

export interface AcademicCompaniesResponse {
  items: AcademicCompanyItem[]
  total: number
  page: number
  limit: number
}

export async function fetchAcademicCompanies(
  search: string,
  page: number,
  limit: number,
): Promise<AcademicCompaniesResponse> {
  const { data } = await api.get<AcademicCompaniesResponse>('/academic/companies', {
    params: {
      search: search.trim() || undefined,
      page,
      limit,
    },
  })
  return data
}
