import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import {
  completeSgkProcessing,
  exportAdministrativeSgkQueue,
  fetchAdministrativeSgkQueue,
  fetchAdministrativeSgkRows,
  fetchSgkDocument,
  fetchSgkPage,
  fetchSgkRows,
  updateSgkStatus,
  uploadSgkDocument,
} from './sgk'

describe('SGK API service', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches and unwraps the existing SGK list response', async () => {
    const rows = [{ id: 'sgk-1', status: 'PENDING' }]
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { items: rows } } as never)

    await expect(fetchSgkRows()).resolves.toEqual(rows)
    expect(get).toHaveBeenCalledWith('/sgk')
  })

  it('updates status using the existing path and payload', async () => {
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: {} } as never)

    await updateSgkStatus('sgk-1', 'ACTIVE')

    expect(patch).toHaveBeenCalledWith('/sgk/sgk-1/status', { status: 'ACTIVE' })
  })

  it('uploads the existing multipart body unchanged', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)
    const formData = new FormData()
    formData.append('file', new Blob(['pdf']), 'record.pdf')

    await uploadSgkDocument('sgk-1', formData)

    expect(post).toHaveBeenCalledWith('/sgk/sgk-1/upload', formData)
  })

  it('downloads the existing document as a blob', async () => {
    const blob = new Blob(['pdf'], { type: 'application/pdf' })
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: blob } as never)

    await expect(fetchSgkDocument('sgk-1')).resolves.toBe(blob)
    expect(get).toHaveBeenCalledWith('/sgk/sgk-1/document', { responseType: 'blob' })
  })

  it('fetches the administrative queue with its existing page size', async () => {
    const rows = [{ id: 'sgk-1', status: 'PENDING' }]
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { items: rows } } as never)

    await expect(fetchAdministrativeSgkQueue()).resolves.toEqual(rows)
    expect(get).toHaveBeenCalledWith('/sgk', { params: { pageSize: 200 } })
  })

  it('fetches administrative SGK rows using the requested page size', async () => {
    const rows = [{ id: 'sgk-1', status: 'PENDING' }]
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { items: rows } } as never)

    await expect(fetchAdministrativeSgkRows(100)).resolves.toEqual(rows)
    expect(get).toHaveBeenCalledWith('/sgk', { params: { pageSize: 100 } })
  })

  it('exports the administrative queue as an existing blob endpoint', async () => {
    const blob = new Blob(['xlsx'])
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: blob } as never)

    await expect(exportAdministrativeSgkQueue()).resolves.toBe(blob)
    expect(get).toHaveBeenCalledWith('/admin-staff/sgk/export', { responseType: 'blob' })
  })

  it('fetches paginated and filtered SGK rows from the server', async () => {
    const payload = { items: [{ id: 'sgk-1', status: 'PENDING' }], total: 250, page: 2, pageSize: 15 }
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: payload } as never)

    await expect(
      fetchSgkPage({ page: 2, pageSize: 15, search: 'ada', status: 'PENDING' }),
    ).resolves.toEqual(payload)
    expect(get).toHaveBeenCalledWith('/sgk', {
      params: { page: 2, pageSize: 15, search: 'ada', status: 'PENDING' },
    })
  })

  it('completes SGK processing atomically with or without a PDF document', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)
    const file = new File(['pdf'], 'sgk.pdf', { type: 'application/pdf' })

    await completeSgkProcessing('sgk-1')
    expect(post).toHaveBeenNthCalledWith(1, '/sgk/sgk-1/complete')

    await completeSgkProcessing('sgk-2', file)
    const [url, body] = post.mock.calls[1]
    expect(url).toBe('/sgk/sgk-2/complete')
    expect(body).toBeInstanceOf(FormData)
    expect((body as FormData).get('file')).toBe(file)
  })
})
