import { api, unwrapPaginated } from '../../../lib/api'

export interface Announcement {
  id: string
  title: string
  content: string
  targetRoles: string[]
  departmentId: string | null
  expiresAt: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface AdministrativeAnnouncement {
  id: string
  title: string
  content: string
  departmentId: string | null
  createdAt: string
  isActive: boolean
}

export const announcementApi = {
  list: async () => (await api.get<Announcement[]>('/announcements')).data,
  listAdministrativePortal: async (): Promise<AdministrativeAnnouncement[]> => {
    const { data } = await api.get<
      AdministrativeAnnouncement[] | { items?: AdministrativeAnnouncement[] }
    >('/announcements')
    return unwrapPaginated(data).map((item) => ({
      id: item.id,
      title: item.title,
      content: item.content,
      departmentId: item.departmentId ?? null,
      createdAt: item.createdAt,
      isActive: item.isActive ?? true,
    }))
  },
  listAdmin: async () => {
    const { data } = await api.get<Announcement[] | { items?: Announcement[] } | null | undefined>(
      '/announcements/admin',
    )
    return data == null ? [] : unwrapPaginated(data)
  },
  create: async (payload: Omit<Announcement, 'id' | 'createdAt' | 'updatedAt'>) => (await api.post<Announcement>('/announcements', payload)).data,
  update: async (id: string, payload: Partial<Omit<Announcement, 'id' | 'createdAt' | 'updatedAt'>>) => (await api.patch<Announcement>(`/announcements/${id}`, payload)).data,
  remove: async (id: string) => { await api.delete(`/announcements/${id}`) },
}
