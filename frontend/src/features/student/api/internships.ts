import { api } from '../../../lib/api'
import type { StudentInternshipListItem } from '../types'

export interface StudentInternshipsResponse {
  data?: StudentInternshipListItem[]
  items?: StudentInternshipListItem[]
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

export async function fetchStudentInternships(
  page: number,
  limit: number,
): Promise<StudentInternshipsResponse> {
  const { data } = await api.get<StudentInternshipsResponse>(
    `/student/internships?page=${page}&limit=${limit}`,
  )
  return data
}
