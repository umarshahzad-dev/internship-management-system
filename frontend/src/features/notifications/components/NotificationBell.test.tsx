import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { api } from '../../../lib/api'
import { AuthProvider } from '../../auth/auth-context'
import type { UserProfile } from '../../auth/auth.types'
import { NotificationBell } from './NotificationBell'

const user: UserProfile = {
  id: 'student-1',
  email: 'student@example.test',
  firstName: 'Ada',
  lastName: 'Student',
  role: 'STUDENT',
  departmentId: 'department-1',
  profilePhotoPath: null,
}

function CurrentPath() {
  return <output aria-label="current path">{useLocation().pathname}</output>
}

function renderBell() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider initialUser={user} restoreSession={false}>
        <MemoryRouter initialEntries={['/student/dashboard']}>
          <NotificationBell />
          <CurrentPath />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  )
}

describe('NotificationBell existing behavior', () => {
  afterEach(() => vi.restoreAllMocks())

  it('shows the unread count and marks an unread notification before navigating', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        notifications: [{
          id: 'notification-1',
          title: 'Application update',
          subject: 'Başvurunuz incelendi',
          body: 'Başvuru durumunu görüntüleyin.',
          linkRoute: '/student/internships',
          readAt: null,
          createdAt: '2026-11-13T08:00:00.000Z',
        }],
        unreadCount: 1,
      },
    } as never)
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)

    renderBell()

    expect(await screen.findByText('1')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Bildirimler' }))
    fireEvent.click(await screen.findByText('Başvurunuz incelendi'))

    await waitFor(() => expect(post).toHaveBeenCalledWith('/notifications/notification-1/read'))
    expect(screen.getByLabelText('current path')).toHaveTextContent('/student/internships')
  })

  it('marks all notifications read through the existing action', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        notifications: [{
          id: 'notification-2',
          title: 'Schedule update',
          subject: 'Takvim güncellendi',
          body: 'Yeni takvim yayınlandı.',
          linkRoute: null,
          readAt: null,
          createdAt: '2026-11-13T08:00:00.000Z',
        }],
        unreadCount: 1,
      },
    } as never)
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)

    renderBell()
    fireEvent.click(screen.getByRole('button', { name: 'Bildirimler' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Tümünü Okundu Say' }))

    await waitFor(() => expect(post).toHaveBeenCalledWith('/notifications/read-all'))
  })

  it('disables background notification polling when the tab is hidden', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    vi.spyOn(api, 'get').mockResolvedValue({ data: { notifications: [], unreadCount: 0 } } as never)

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider initialUser={user} restoreSession={false}>
          <MemoryRouter initialEntries={['/student/dashboard']}>
            <NotificationBell />
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>,
    )

    await waitFor(() => expect(api.get).toHaveBeenCalledTimes(1))
    const query = queryClient.getQueryCache().find({ queryKey: ['notifications', user.id] })
    const observerOptions = (query?.observers[0] as { options?: { refetchIntervalInBackground?: boolean; refetchInterval?: number } } | undefined)?.options
    expect(observerOptions?.refetchIntervalInBackground).toBe(false)
    expect(observerOptions?.refetchInterval).toBe(60_000)
  })
})
