import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import {
  downloadRequiredInternshipDocument,
  downloadStudentResource,
  fetchStudentResources,
} from './documents'

describe('student documents API service', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches the current list of student resources', async () => {
    const resources = [{ id: 'resource-1', title: 'Guide' }]
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: resources } as never)

    await expect(fetchStudentResources()).resolves.toBe(resources)
    expect(get).toHaveBeenCalledWith('/student/resources')
  })

  it('downloads the selected resource as a blob', async () => {
    const blob = new Blob(['resource'])
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: blob } as never)

    await expect(downloadStudentResource('resource-1')).resolves.toBe(blob)
    expect(get).toHaveBeenCalledWith('/student/resources/resource-1/download', {
      responseType: 'blob',
    })
  })

  it('downloads the required internship document as a blob', async () => {
    const blob = new Blob(['document'])
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: blob } as never)

    await expect(downloadRequiredInternshipDocument()).resolves.toBe(blob)
    expect(get).toHaveBeenCalledWith('/student/documents/zorunlu-staj-belgesi', {
      responseType: 'blob',
    })
  })
})
