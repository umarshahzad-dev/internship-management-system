import { api } from '../../../lib/api'
import type { StudentCompany } from '../types'

export interface StudentCompaniesResponse {
  data?: StudentCompany[]
  items?: StudentCompany[]
  meta?: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
  total?: number
  page?: number
  limit?: number
}

export async function fetchStudentCompanies(queryString: string): Promise<StudentCompaniesResponse> {
  const { data } = await api.get<StudentCompaniesResponse>(
    `/student/companies?${queryString}`,
  )
  return data
}
