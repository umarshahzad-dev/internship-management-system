import { describe, expect, it } from 'vitest'
import type { Announcement } from '../../announcement'
import { filterAcademicAnnouncements } from './announcement-filters'

function announcement(
  id: string,
  title: string,
  departmentId: string | null,
  isActive: boolean,
): Announcement {
  return {
    id,
    title,
    content: 'Staj duyurusu',
    targetRoles: ['STUDENT'],
    departmentId,
    expiresAt: null,
    isActive,
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
  }
}

describe('filterAcademicAnnouncements', () => {
  const announcements = [
    announcement('own-active', 'Bölüm başvurusu', 'department-a', true),
    announcement('university-active', 'Üniversite duyurusu', null, true),
    announcement('other-active', 'Diğer bölüm duyurusu', 'department-b', true),
    announcement('own-draft', 'Bölüm taslağı', 'department-a', false),
  ]

  it('includes active university and own-department items while excluding other departments and drafts', () => {
    expect(filterAcademicAnnouncements(announcements, '', 'true', 'department-a').map(({ id }) => id)).toEqual([
      'own-active',
      'university-active',
    ])
  })

  it('keeps drafts available when status is unfiltered and applies the existing search', () => {
    expect(filterAcademicAnnouncements(announcements, 'taslağı', '', 'department-a').map(({ id }) => id)).toEqual([
      'own-draft',
    ])
  })
})
