import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { fetchDocumentPreviewBlob } from './document-preview'

describe('document preview API', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches the normalized document URL as a Blob', async () => {
    const blob = new Blob(['document'], { type: 'application/pdf' })
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: blob } as never)

    await expect(fetchDocumentPreviewBlob('/student/files/document-1')).resolves.toBe(blob)
    expect(get).toHaveBeenCalledWith('/student/files/document-1', { responseType: 'blob' })
  })
})
