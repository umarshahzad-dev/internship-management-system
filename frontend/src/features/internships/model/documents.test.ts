import { describe, expect, it } from 'vitest'
import type { ApplicationDocument } from './documents'
import { filterAndSortApplicationDocuments } from './documents'

const documents: ApplicationDocument[] = [
  {
    id: 'document-1',
    originalFilename: 'logbook.pdf',
    status: 'PENDING',
    documentTypeName: 'Staj defteri',
    versionNumber: 2,
  },
  {
    id: 'document-2',
    originalFilename: 'application.pdf',
    status: 'ACCEPTED',
    documentType: { name: 'Başvuru formu' },
    versionNumber: 1,
  },
  {
    id: 'document-3',
    originalFilename: 'other.pdf',
    status: 'REJECTED',
    documentTypeName: 'Ek belge',
    versionNumber: 10,
  },
]

describe('filterAndSortApplicationDocuments', () => {
  it('searches case-insensitively across filename, status, and document type labels', () => {
    expect(filterAndSortApplicationDocuments(documents, 'LOGBOOK', '').map(({ id }) => id)).toEqual([
      'document-1',
    ])
    expect(filterAndSortApplicationDocuments(documents, 'accepted', '').map(({ id }) => id)).toEqual([
      'document-2',
    ])
    expect(filterAndSortApplicationDocuments(documents, 'başvuru', '').map(({ id }) => id)).toEqual([
      'document-2',
    ])
  })

  it('sorts selected values as strings and leaves source order unchanged when no sort is selected', () => {
    expect(filterAndSortApplicationDocuments(documents, '', 'versionNumber').map(({ id }) => id)).toEqual([
      'document-2',
      'document-3',
      'document-1',
    ])
    expect(filterAndSortApplicationDocuments(documents, '', '').map(({ id }) => id)).toEqual([
      'document-1',
      'document-2',
      'document-3',
    ])
    expect(documents.map(({ id }) => id)).toEqual([
      'document-1',
      'document-2',
      'document-3',
    ])
  })
})
