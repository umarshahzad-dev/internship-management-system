import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import {
  createInternshipDraft,
  fetchInternshipChecklistDocumentTypes,
  fetchInternshipChecklistDocuments,
  performInternshipListAction,
  updateInternshipDraft,
} from './operations'

describe('internship list API operations', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches documents and document types from their existing endpoints', async () => {
    const documents = [{ documentTypeId: 'type-1', status: 'ACCEPTED' }]
    const types = [{ id: 'type-1', isRequired: true, source: 'EXTERNAL_UPLOAD' }]
    const get = vi.spyOn(api, 'get')
      .mockResolvedValueOnce({ data: documents } as never)
      .mockResolvedValueOnce({ data: types } as never)

    await expect(fetchInternshipChecklistDocuments('internship-1')).resolves.toBe(documents)
    await expect(fetchInternshipChecklistDocumentTypes()).resolves.toBe(types)
    expect(get).toHaveBeenNthCalledWith(1, '/internships/internship-1/documents')
    expect(get).toHaveBeenNthCalledWith(2, '/document-types')
  })

  it('posts each allowed list action without a body', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)

    await performInternshipListAction('internship-1', 'submit')
    await performInternshipListAction('internship-1', 'withdraw')
    await performInternshipListAction('internship-1', 'complete')

    expect(post).toHaveBeenNthCalledWith(1, '/internships/internship-1/submit')
    expect(post).toHaveBeenNthCalledWith(2, '/internships/internship-1/withdraw')
    expect(post).toHaveBeenNthCalledWith(3, '/internships/internship-1/complete')
  })

  it('updates and creates a draft with the existing method and payload', async () => {
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: {} } as never)
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)
    const value = { companyId: 'company-1', startDate: '2026-07-01', endDate: '2026-08-01' }

    await updateInternshipDraft('internship-1', value)
    await createInternshipDraft(value)

    expect(patch).toHaveBeenCalledWith('/internships/internship-1', value)
    expect(post).toHaveBeenCalledWith('/internships', value)
  })
})
