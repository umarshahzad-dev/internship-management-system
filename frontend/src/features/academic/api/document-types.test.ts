import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import {
  createDocumentType,
  deleteDocumentType,
  fetchDocumentTypes,
  updateDocumentType,
} from './document-types'
import type { DocumentTypeItem, SaveDocumentTypeInput } from './document-types'

describe('academic document type API service', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches the current document type list', async () => {
    const items = [{ id: 'type-1', name: 'Signed form' }] as DocumentTypeItem[]
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: items } as never)

    await expect(fetchDocumentTypes()).resolves.toBe(items)
    expect(get).toHaveBeenCalledWith('/academic/document-types')
  })

  it('preserves the create and update methods and complete payload', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: {} } as never)
    const input: SaveDocumentTypeInput = {
      name: 'Internship acceptance form',
      description: undefined,
      source: 'EXTERNAL_UPLOAD',
      allowedFormats: ['pdf', 'jpg'],
      maxSizeMb: 5,
      isRequired: true,
      displayOrder: 2,
    }

    await createDocumentType(input)
    await updateDocumentType('type-1', input)

    expect(post).toHaveBeenCalledWith('/academic/document-types', input)
    expect(patch).toHaveBeenCalledWith('/academic/document-types/type-1', input)
  })

  it('deletes through the current document type endpoint', async () => {
    const remove = vi.spyOn(api, 'delete').mockResolvedValue({ data: {} } as never)

    await deleteDocumentType('type-1')

    expect(remove).toHaveBeenCalledWith('/academic/document-types/type-1')
  })
})
