import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import {
  approveApplication,
  downloadApplicationDocument,
  fetchApplication,
  fetchApplications,
  rejectApplication,
  requestApplicationRevision,
} from './applications'
import type { ApplicationDetail } from './applications'

describe('academic application API service', () => {
  afterEach(() => vi.restoreAllMocks())

  it('lists applications with the existing status, search, page and limit parameters', async () => {
    const result = { items: [], total: 0, page: 2, limit: 15 }
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: result } as never)

    await expect(fetchApplications({
      status: 'ALL',
      search: undefined,
      page: 2,
      limit: 15,
    })).resolves.toBe(result)

    expect(get).toHaveBeenCalledWith('/academic/applications', {
      params: { status: 'ALL', search: undefined, page: 2, limit: 15 },
    })
  })

  it('fetches the selected application detail using its existing URL', async () => {
    const detail = { id: 'application-1' } as ApplicationDetail
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: detail } as never)

    await expect(fetchApplication('application-1')).resolves.toBe(detail)
    expect(get).toHaveBeenCalledWith('/academic/applications/application-1')
  })

  it('keeps the current approve, reject and revision methods and payloads', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)

    await approveApplication('application-1')
    await rejectApplication('application-2', 'The submitted dates are incomplete.')
    await requestApplicationRevision('application-3', 'Please replace the signed form.')

    expect(post).toHaveBeenNthCalledWith(
      1,
      '/academic/applications/application-1/approve',
    )
    expect(post).toHaveBeenNthCalledWith(
      2,
      '/academic/applications/application-2/reject',
      { reason: 'The submitted dates are incomplete.' },
    )
    expect(post).toHaveBeenNthCalledWith(
      3,
      '/academic/applications/application-3/request-revision',
      { reason: 'Please replace the signed form.' },
    )
  })

  it('keeps the current API prefix removal and blob response mode for document downloads', async () => {
    const blob = new Blob(['existing document'])
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: blob } as never)

    await expect(
      downloadApplicationDocument('/api/v1/academic/applications/application-1/documents/document-1'),
    ).resolves.toBe(blob)

    expect(get).toHaveBeenCalledWith(
      '/academic/applications/application-1/documents/document-1',
      { responseType: 'blob' },
    )
  })
})
