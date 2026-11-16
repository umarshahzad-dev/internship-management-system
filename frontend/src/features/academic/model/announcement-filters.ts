import { matchesAnnouncementSearch, type Announcement } from '../../announcement'

export function filterAcademicAnnouncements(
  announcements: Announcement[],
  search: string,
  activeFilter: string,
  departmentId: string | null | undefined,
): Announcement[] {
  return announcements.filter((announcement) => {
    const matchesSearch = matchesAnnouncementSearch(announcement, search)
    const matchesStatus =
      activeFilter === '' || String(announcement.isActive !== false) === activeFilter
    const matchesDepartment =
      !announcement.departmentId || announcement.departmentId === departmentId

    return matchesSearch && matchesStatus && matchesDepartment
  })
}
