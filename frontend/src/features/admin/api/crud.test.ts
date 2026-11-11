import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import {
  activateCompany,
  createAdminRecord,
  deactivateCompany,
  importCompanyCsv,
  updateAdminRecord,
  verifyCompany,
} from './crud'

describe('admin CRUD API operations', () => {
  afterEach(() => vi.restoreAllMocks())

  it('creates and updates records using the configured endpoint and same payload', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: {} } as never)
    const payload = { title: 'Internship document', isRequired: true }

    await createAdminRecord('/document-types', payload)
    await updateAdminRecord('/document-types', 'type-1', payload)

    expect(post).toHaveBeenCalledWith('/document-types', payload)
    expect(patch).toHaveBeenCalledWith('/document-types/type-1', payload)
  })

  it('keeps the existing company action endpoints and bodyless POST requests', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)

    await deactivateCompany('company-1')
    await activateCompany('company-1')
    await verifyCompany('company-1')

    expect(post).toHaveBeenNthCalledWith(1, '/companies/company-1/deactivate')
    expect(post).toHaveBeenNthCalledWith(2, '/companies/company-1/activate')
    expect(post).toHaveBeenNthCalledWith(3, '/companies/company-1/verify')
  })

  it('passes the current CSV multipart form body unchanged', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)
    const formData = new FormData()
    formData.append('file', new Blob(['csv']), 'companies.csv')

    await importCompanyCsv(formData)

    expect(post).toHaveBeenCalledWith('/companies/import', formData)
  })
})
