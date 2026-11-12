import { describe, expect, it } from 'vitest'
import { buildAdminCrudPayload } from './admin-crud-payload'

describe('buildAdminCrudPayload', () => {
  it('removes blank strings while preserving non-string values for catalog records', () => {
    expect(
      buildAdminCrudPayload('companies', {
        name: 'Example Co',
        address: '   ',
        active: false,
        count: 0,
      }),
    ).toEqual({
      name: 'Example Co',
      active: false,
      count: 0,
    })
  })

  it('keeps existing document type parsing and numeric conversion', () => {
    expect(
      buildAdminCrudPayload('document-types', {
        name: 'Transcript',
        description: '  ',
        allowedFileTypes: ' .pdf, image/png, , .jpg ',
        maxFileSize: '2048',
        isRequired: false,
      }),
    ).toEqual({
      name: 'Transcript',
      allowedFileTypes: ['.pdf', 'image/png', '.jpg'],
      maxFileSize: 2048,
      isRequired: false,
    })
  })

  it('preserves existing falsy maximum size and non-string file type behavior', () => {
    expect(
      buildAdminCrudPayload('document-types', {
        allowedFileTypes: ['.pdf'],
        maxFileSize: 0,
      }),
    ).toEqual({
      allowedFileTypes: ['.pdf'],
      maxFileSize: undefined,
    })
  })
})
