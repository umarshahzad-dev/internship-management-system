import { api } from '../../../lib/api'

export function createAdminRecord(endpoint: string, payload: Record<string, unknown>) {
  return api.post(endpoint, payload)
}

export function updateAdminRecord(endpoint: string, id: string, payload: Record<string, unknown>) {
  return api.patch(`${endpoint}/${id}`, payload)
}

export function deactivateCompany(id: string) {
  return api.post(`/companies/${id}/deactivate`)
}

export function activateCompany(id: string) {
  return api.post(`/companies/${id}/activate`)
}

export function verifyCompany(id: string) {
  return api.post(`/companies/${id}/verify`)
}

export function importCompanyCsv(formData: FormData) {
  return api.post('/companies/import', formData)
}
