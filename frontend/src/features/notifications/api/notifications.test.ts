import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { fetchNotifications, markAllNotificationsRead, markNotificationRead } from './notifications'

describe('notifications API service', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches the existing notification response', async () => {
    const response = { notifications: [], unreadCount: 0 }
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: response } as never)

    await expect(fetchNotifications()).resolves.toBe(response)
    expect(get).toHaveBeenCalledWith('/notifications')
  })

  it('marks one notification as read with the existing bodyless POST', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)

    await markNotificationRead('notification-1')

    expect(post).toHaveBeenCalledWith('/notifications/notification-1/read')
  })

  it('marks all notifications as read with the existing bodyless POST', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)

    await markAllNotificationsRead()

    expect(post).toHaveBeenCalledWith('/notifications/read-all')
  })
})
