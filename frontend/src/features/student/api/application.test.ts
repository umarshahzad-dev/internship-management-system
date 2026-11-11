import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import {
  createStudentApplicationDraft,
  deleteStudentApplicationDocument,
  fetchStudentApplicationCalendar,
  fetchStudentApplicationDocumentTypes,
  fetchStudentApplicationInternship,
  fetchStudentApplicationProfile,
  fetchStudentCompanies,
  saveStudentApplicationDraft,
  submitStudentApplication,
  uploadStudentApplicationDocument,
} from './application'

describe('student application API service', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches companies from the current select-list endpoint and response fields', async () => {
    const companies = [{ id: 'company-1', name: 'Company' }]
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { items: companies } } as never)

    await expect(fetchStudentCompanies()).resolves.toBe(companies)
    expect(get).toHaveBeenCalledWith('/student/companies?limit=100')
  })

  it('fetches the calendar and profile from their existing endpoints', async () => {
    const calendar = { terms: [], holidays: [] }
    const profile = { minInternshipDays: 20, maxInternshipDays: 60 }
    const get = vi.spyOn(api, 'get')
      .mockResolvedValueOnce({ data: calendar } as never)
      .mockResolvedValueOnce({ data: profile } as never)

    await expect(fetchStudentApplicationCalendar()).resolves.toBe(calendar)
    await expect(fetchStudentApplicationProfile()).resolves.toBe(profile)
    expect(get).toHaveBeenNthCalledWith(1, '/student/calendar')
    expect(get).toHaveBeenNthCalledWith(2, '/student/profile')
  })

  it('supports both current document-type response formats', async () => {
    const arrayItems = [{ id: 'doc-array', name: 'Array', source: 'EXTERNAL_UPLOAD', isRequired: true }]
    const objectItems = [{ id: 'doc-items', name: 'Items', source: 'EXTERNAL_UPLOAD', isRequired: false }]
    vi.spyOn(api, 'get')
      .mockResolvedValueOnce({ data: arrayItems } as never)
      .mockResolvedValueOnce({ data: { items: objectItems } } as never)

    await expect(fetchStudentApplicationDocumentTypes()).resolves.toBe(arrayItems)
    await expect(fetchStudentApplicationDocumentTypes()).resolves.toBe(objectItems)
  })

  it('fetches an existing internship by its current student endpoint', async () => {
    const internship = { id: 'internship-1', status: 'REVISION_REQUESTED' }
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: internship } as never)

    await expect(fetchStudentApplicationInternship('internship-1')).resolves.toBe(internship)
    expect(get).toHaveBeenCalledWith('/student/internships/internship-1')
  })

  it('creates or updates a draft with the same method, URL and payload', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { id: 'created' } } as never)
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: { id: 'updated' } } as never)
    const payload = { startDate: '2026-07-01', companyId: 'company-1' }

    await expect(saveStudentApplicationDraft(null, payload)).resolves.toEqual({ id: 'created' })
    await expect(saveStudentApplicationDraft('internship-1', payload)).resolves.toEqual({ id: 'updated' })
    expect(post).toHaveBeenCalledWith('/student/internships/draft', payload)
    expect(patch).toHaveBeenCalledWith('/student/internships/internship-1/draft', payload)
  })

  it('creates a draft before later submit or upload operations using the current endpoint', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { id: 'created' } } as never)
    const payload = { supervisor: { fullName: 'Supervisor' } }

    await expect(createStudentApplicationDraft(payload)).resolves.toEqual({ id: 'created' })
    expect(post).toHaveBeenCalledWith('/student/internships/draft', payload)
  })

  it('submits an internship without adding a request body', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { status: 'PENDING_COMMISSION' } } as never)

    await expect(submitStudentApplication('internship-1')).resolves.toEqual({ status: 'PENDING_COMMISSION' })
    expect(post).toHaveBeenCalledWith('/student/internships/internship-1/submit')
  })

  it('uploads the same multipart fields and explicit content type', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { id: 'document-1' } } as never)
    const file = new File(['pdf'], 'record.pdf', { type: 'application/pdf' })

    await uploadStudentApplicationDocument('internship-1', 'type-1', file)

    const [, formData, options] = post.mock.calls[0] as [string, FormData, { headers: object }]
    expect(post.mock.calls[0][0]).toBe('/student/internships/internship-1/documents')
    expect([...formData.entries()].map(([key, value]) => [key, value instanceof File ? value.name : value]))
      .toEqual([['file', 'record.pdf'], ['documentTypeId', 'type-1']])
    expect(options).toEqual({ headers: { 'Content-Type': 'multipart/form-data' } })
  })

  it('deletes an uploaded document from its current endpoint', async () => {
    const remove = vi.spyOn(api, 'delete').mockResolvedValue({ data: {} } as never)

    await deleteStudentApplicationDocument('internship-1', 'document-1')

    expect(remove).toHaveBeenCalledWith('/student/internships/internship-1/documents/document-1')
  })
})
