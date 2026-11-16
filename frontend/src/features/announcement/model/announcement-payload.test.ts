import { describe, expect, it } from 'vitest'
import { buildAnnouncementPayload } from './announcement-payload'

describe('buildAnnouncementPayload', () => {
  it('trims copy and preserves the selected scope, audience, expiry, and status', () => {
    expect(buildAnnouncementPayload('  Başlık  ', '  Duyuru içeriği  ', 'department-1', false)).toEqual({
      title: 'Başlık',
      content: 'Duyuru içeriği',
      targetRoles: ['STUDENT', 'ACADEMIC', 'ADMINISTRATIVE'],
      departmentId: 'department-1',
      expiresAt: null,
      isActive: false,
    })
  })
})
