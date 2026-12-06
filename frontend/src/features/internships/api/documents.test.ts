import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import {
  fetchInternshipDocuments,
  fetchRequiredDocumentTypes,
  reviewApplicationDocument,
  uploadInternshipDocument,
} from './documents'

describe('internship documents API service', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches documents for the current internship', async () => {
    const documents = [{ id: 'document-1', status: 'PENDING' }]
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: documents } as never)

    await expect(fetchInternshipDocuments('internship-1')).resolves.toBe(documents)
    expect(get).toHaveBeenCalledWith('/internships/internship-1/documents')
  })

  it('fetches the current required document types', async () => {
    const documentTypes = [{ id: 'type-1', name: 'Application form' }]
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: documentTypes } as never)

    await expect(fetchRequiredDocumentTypes()).resolves.toBe(documentTypes)
    expect(get).toHaveBeenCalledWith('/document-types')
  })

  it('accepts a document with the existing undefined body', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)

    await reviewApplicationDocument('document-1', 'accept')

    expect(post).toHaveBeenCalledWith('/application-documents/document-1/accept', undefined)
  })

  it('rejects a document with the existing reason payload', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)

    await reviewApplicationDocument('document-1', 'reject', 'Missing signature')

    expect(post).toHaveBeenCalledWith('/application-documents/document-1/reject', {
      reason: 'Missing signature',
    })
  })

  it('uploads the FormData assembled by the page unchanged', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)
    const formData = new FormData()
    formData.append('file', new File(['document'], 'application.pdf'))
    formData.append('documentTypeId', 'type-1')

    await uploadInternshipDocument('internship-1', formData)

    expect(post).toHaveBeenCalledWith('/internships/internship-1/documents', formData)
  })
})
