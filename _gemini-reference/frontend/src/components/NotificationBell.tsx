import { useState, useRef, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Bell, Check, CheckCheck } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../features/auth/auth-context'

export interface AppNotificationItem {
  id: string
  title: string
  subject: string
  body: string
  linkRoute?: string | null
  readAt: string | null
  createdAt: string
}

interface NotificationsResponse {
  notifications: AppNotificationItem[]
  unreadCount: number
}

export function NotificationBell() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const queryClient = useQueryClient()

  const { data } = useQuery<NotificationsResponse>({
    queryKey: ['notifications', user?.id],
    queryFn: async () => {
      const res = await api.get<NotificationsResponse>('/notifications')
      return res.data
    },
    enabled: Boolean(user),
    refetchInterval: 30_000,
  })

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.post(`/notifications/${id}/read`)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications', user?.id] })
    },
  })

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      await api.post('/notifications/read-all')
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications', user?.id] })
    },
  })

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  const unreadCount = data?.unreadCount ?? 0
  const notifications = data?.notifications ?? []

  const handleNotificationClick = (n: AppNotificationItem) => {
    if (!n.readAt) {
      markReadMutation.mutate(n.id)
    }
    if (n.linkRoute) {
      setIsOpen(false)
      navigate(n.linkRoute)
    }
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        id="notification-bell-btn"
        aria-label="Bildirimler"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-700 shadow-sm transition hover:bg-gray-50 hover:text-navy focus:outline-none focus:ring-2 focus:ring-navy"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white shadow-sm">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 max-w-[400px] rounded-xl border border-gray-200 bg-white p-2 shadow-xl z-50 animate-in fade-in-50 duration-150">
          <div className="flex items-center justify-between border-b border-gray-100 px-3 py-2">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-navy">Bildirimler</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                  {unreadCount} yeni
                </span>
              )}
            </div>
            {notifications.length > 0 && unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllReadMutation.mutate()}
                disabled={markAllReadMutation.isPending}
                className="inline-flex items-center gap-1 text-xs font-medium text-navy hover:underline cursor-pointer disabled:opacity-50"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Tümünü Okundu Say
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-gray-50 py-1">
            {notifications.length === 0 ? (
              <div className="p-4 text-center text-xs text-gray-500">
                Henüz bir bildiriminiz bulunmuyor.
              </div>
            ) : (
              notifications.map((n) => {
                const isUnread = !n.readAt
                return (
                  <div
                    key={n.id}
                    onClick={() => handleNotificationClick(n)}
                    className={`group relative flex items-start gap-3 p-3 text-left transition rounded-lg cursor-pointer ${
                      isUnread ? 'bg-amber-50/50 hover:bg-amber-50' : 'hover:bg-gray-50'
                    }`}
                  >
                    {isUnread && (
                      <span className="mt-1.5 h-2 w-2 rounded-full bg-blue-600 shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <p className={`text-xs truncate ${isUnread ? 'font-bold text-navy' : 'font-medium text-gray-700'}`}>
                          {n.subject}
                        </p>
                        <span className="text-[10px] text-gray-400 shrink-0">
                          {new Date(n.createdAt).toLocaleDateString('tr-TR', {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-gray-600 line-clamp-2">{n.body}</p>
                    </div>
                    {isUnread && (
                      <button
                        type="button"
                        title="Okundu olarak işaretle"
                        onClick={(e) => {
                          e.stopPropagation()
                          markReadMutation.mutate(n.id)
                        }}
                        className="mt-0.5 text-gray-400 hover:text-navy opacity-0 group-hover:opacity-100 transition"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}
