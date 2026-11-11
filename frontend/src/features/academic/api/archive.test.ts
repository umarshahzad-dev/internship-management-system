import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import {
  downloadArchiveDocument,
  exportAcademicArchiveExcel,
  exportAcademicArchiveZip,
  fetchAcademicArchive,
} from './archive'

describe('academic archive API service', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches the archive with the existing filter and pagination parameters', async () => {
    const response = { items: [], total: 0, page: 1, limit: 15 }
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: response } as never)
    const params = { search: 'student', result: 'PASS' as const, termId: undefined, page: 1, limit: 15 }

    await expect(fetchAcademicArchive(params)).resolves.toBe(response)
    expect(get).toHaveBeenCalledWith('/academic/archive', { params })
  })

  it('downloads an archive document from the supplied current URL as a blob', async () => {
    const blob = new Blob(['document'])
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: blob } as never)

    await expect(downloadArchiveDocument('/internships/internship-1/staj-defteri')).resolves.toBe(blob)
    expect(get).toHaveBeenCalledWith('/internships/internship-1/staj-defteri', {
      responseType: 'blob',
    })
  })

  it('exports the current filtered archive as an Excel blob', async () => {
    const blob = new Blob(['xlsx'])
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: blob } as never)
    const params = { search: undefined, result: undefined, termId: 'term-1' }

    await expect(exportAcademicArchiveExcel(params)).resolves.toBe(blob)
    expect(get).toHaveBeenCalledWith('/academic/archive/export-excel', {
      params,
      responseType: 'blob',
    })
  })

  it('exports the current filtered archive as a ZIP blob', async () => {
    const blob = new Blob(['zip'])
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: blob } as never)
    const params = { search: 'student', result: 'FAIL' as const, termId: undefined }

    await expect(exportAcademicArchiveZip(params)).resolves.toBe(blob)
    expect(get).toHaveBeenCalledWith('/academic/archive/export-bulk-zip', {
      params,
      responseType: 'blob',
    })
  })
})
