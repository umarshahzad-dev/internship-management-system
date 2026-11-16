import type { Announcement } from '../api/announcement.api'

type AnnouncementPayload = Omit<Announcement, 'id' | 'createdAt' | 'updatedAt'>

export function buildAnnouncementPayload(
  title: string,
  content: string,
  departmentId: string | null,
  isActive: boolean,
): AnnouncementPayload {
  return {
    title: title.trim(),
    content: content.trim(),
    targetRoles: ['STUDENT', 'ACADEMIC', 'ADMINISTRATIVE'],
    departmentId,
    expiresAt: null,
    isActive,
  }
}
