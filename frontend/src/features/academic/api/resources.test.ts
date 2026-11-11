import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import {
  deleteResource,
  downloadResource,
  fetchResources,
  uploadResource,
} from './resources'
import type { ResourceItem } from './resources'

describe('academic resources API service', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches the existing resource list', async () => {
    const resources = [{ id: 'resource-1', title: 'Guide' }] as ResourceItem[]
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: resources } as never)

    await expect(fetchResources()).resolves.toBe(resources)
    expect(get).toHaveBeenCalledWith('/academic/resources')
  })

  it('uploads the existing FormData with the current multipart header', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)
    const formData = new FormData()
    formData.append('title', 'Guide')
    formData.append('file', new File(['guide'], 'guide.pdf', { type: 'application/pdf' }))

    await uploadResource(formData)

    expect(post).toHaveBeenCalledWith('/academic/resources', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  })

  it('deletes by the current resource ID endpoint', async () => {
    const remove = vi.spyOn(api, 'delete').mockResolvedValue({ data: {} } as never)

    await deleteResource('resource-1')

    expect(remove).toHaveBeenCalledWith('/academic/resources/resource-1')
  })

  it('downloads the existing resource endpoint as a blob', async () => {
    const blob = new Blob(['resource'])
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: blob } as never)

    await expect(downloadResource('resource-1')).resolves.toBe(blob)
    expect(get).toHaveBeenCalledWith('/academic/resources/resource-1/download', {
      responseType: 'blob',
    })
  })
})
