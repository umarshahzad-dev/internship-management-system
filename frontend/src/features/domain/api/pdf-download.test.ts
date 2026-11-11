import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { fetchGeneratedPdf, fetchPdfStudentOptions } from './pdf-download'

describe('PDF download API', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches users for the existing admin student chooser', async () => {
    const students = [{ id: 'student-1', firstName: 'Ada', lastName: 'Yılmaz', role: 'STUDENT' }]
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { items: students } } as never)

    await expect(fetchPdfStudentOptions()).resolves.toEqual(students)
    expect(get).toHaveBeenCalledWith('/users')
  })

  it('downloads a generated document with blob response handling', async () => {
    const blob = new Blob(['pdf'])
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: blob } as never)

    await expect(fetchGeneratedPdf('/internships/internship-1/application-form')).resolves.toBe(blob)
    expect(get).toHaveBeenCalledWith('/internships/internship-1/application-form', {
      responseType: 'blob',
    })
  })
})
