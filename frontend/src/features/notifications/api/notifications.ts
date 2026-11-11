import { api } from '../../../lib/api'

export interface AppNotificationItem {
  id: string
  title: string
  subject: string
  body: string
  linkRoute?: string | null
  readAt: string | null
  createdAt: string
}

export interface NotificationsResponse {
  notifications: AppNotificationItem[]
  unreadCount: number
}

export async function fetchNotifications(): Promise<NotificationsResponse> {
  const { data } = await api.get<NotificationsResponse>('/notifications')
  return data
}

export function markNotificationRead(id: string) {
  return api.post(`/notifications/${id}/read`)
}

export function markAllNotificationsRead() {
  return api.post('/notifications/read-all')
}
