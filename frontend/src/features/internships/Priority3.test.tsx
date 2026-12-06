import { describe, expect, it } from 'vitest'
import {
  buildDocumentChecklist,
  groupDailyLogs,
} from './priority3'
import { studentOperationsDocuments } from '../student/model/operations-documents'

describe('Priority 3 student workflow helpers', () => {
  it('groups daily logs by date for a date-first timeline', () => {
    const grouped = groupDailyLogs([
      { id: '1', internshipId: 'i', logDate: '2026-07-02', content: 'İkinci gün' },
      { id: '2', internshipId: 'i', logDate: '2026-07-01', content: 'İlk gün' },
      { id: '3', internshipId: 'i', logDate: '2026-07-02', content: 'Öğleden sonra' },
    ])
    expect(grouped.map((day) => day.date)).toEqual(['2026-07-01', '2026-07-02'])
    expect(grouped[1].entries).toHaveLength(2)
  })

  it('exposes the mandated student operations document checklist', () => {
    expect(studentOperationsDocuments).toHaveLength(6)
    expect(studentOperationsDocuments.map((item) => item.label)).toContain('Zorunlu Staj Belgesi')
  })

  it('uses the latest version for required external documents and defaults missing versions to pending', () => {
    const checklist = buildDocumentChecklist(
      [
        { id: 'passport', name: 'Pasaport', isRequired: true },
        { id: 'insurance', name: 'Sigorta', isRequired: true, source: 'EXTERNAL_UPLOAD' },
        { id: 'system', name: 'Sistem belgesi', isRequired: true, source: 'SYSTEM_GENERATED' },
        { id: 'optional', name: 'İsteğe bağlı', isRequired: false },
      ],
      [
        { id: 'passport-v1', documentTypeId: 'passport', status: 'ACCEPTED', versionNumber: 1 },
        { id: 'passport-v2', documentType: { id: 'passport' }, status: 'REJECTED', versionNumber: 2 },
      ],
    )

    expect(checklist).toEqual([
      { id: 'passport', name: 'Pasaport', isRequired: true, status: 'REJECTED', versionNumber: 2 },
      { id: 'insurance', name: 'Sigorta', isRequired: true, source: 'EXTERNAL_UPLOAD', status: 'PENDING', versionNumber: 0 },
    ])
  })
})
