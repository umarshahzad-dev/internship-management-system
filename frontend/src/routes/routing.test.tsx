import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import App from '../App'
import { api } from '../lib/api'
import { canAccessRoute } from './route-permissions'

describe('Phase 3 routing and permissions', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/login')
  })
  afterEach(() => vi.restoreAllMocks())

  it('serves public employer token and verification routes without the authenticated shell', async () => {
    window.history.pushState({}, '', '/employer/evaluate/demo-token')
    render(<App />)

    expect(await screen.findByRole('heading', { name: 'İşveren değerlendirmesi' }, { timeout: 10000 })).toBeVisible()
    expect(screen.queryByRole('navigation', { name: 'Ana menü' })).not.toBeInTheDocument()
  }, 15000)

  it('redirects unauthenticated users from protected routes to login', async () => {
    window.history.pushState({}, '', '/internships')
    render(<App isAuthenticated={false} />)

    expect(await screen.findByRole('heading', { name: 'Oturum aç' }, { timeout: 10000 })).toBeVisible()
    expect(window.location.pathname).toBe('/login')
  }, 15000)

  it('redirects legacy calendar and holidays routes to the unified calendar page', () => {
    window.history.pushState({}, '', '/calendars')
    const { unmount } = render(<App isAuthenticated role="ADMIN" />)
    expect(window.location.pathname).toBe('/calendar')
    unmount()

    window.history.pushState({}, '', '/holidays')
    render(<App isAuthenticated role="ADMIN" />)
    expect(window.location.pathname).toBe('/calendar')
  })

  it('renders the institutional shell and student navigation for an authenticated user', async () => {
    window.history.pushState({}, '', '/dashboard')
    render(<App isAuthenticated role="STUDENT" />)

    expect(screen.getByRole('navigation', { name: 'Ana menü' })).toBeVisible()
    expect(await screen.findByRole('heading', { name: /Öğrenci/ })).toBeVisible()
    expect(screen.getByRole('link', { name: 'Stajlarım' })).toHaveAttribute('href', '/student/internships')
  })

  it('enforces role permissions and permits the same route for administrators', async () => {
    window.history.pushState({}, '', '/users')
    const { unmount } = render(<App isAuthenticated role="STUDENT" />)
    expect(screen.getByRole('alert', { name: 'Erişim yetkiniz yok' })).toBeVisible()
    unmount()

    window.history.pushState({}, '', '/users')
    render(<App isAuthenticated role="ADMIN" />)
    expect(await screen.findByRole('heading', { name: 'Kullanıcı yönetimi' })).toBeVisible()
  })

  it('allows every authenticated role to open its own profile', () => {
    expect(canAccessRoute('profile', 'ADMIN')).toBe(true)
    expect(canAccessRoute('profile', 'ACADEMIC')).toBe(true)
    expect(canAccessRoute('profile', 'ADMINISTRATIVE')).toBe(true)
    expect(canAccessRoute('profile', 'STUDENT')).toBe(true)
  })

  it('supports logout navigation from the authenticated shell', async () => {
    const user = userEvent.setup()
    vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)
    window.history.pushState({}, '', '/dashboard')
    render(<App isAuthenticated role="ACADEMIC" />)

    await user.click(screen.getByRole('button', { name: 'Oturumu kapat' }))
    expect(await screen.findByRole('heading', { name: 'Oturum aç' }, { timeout: 5000 })).toBeVisible()
  })

  it('redirects to the dashboard after a successful browser login', async () => {
    const user = userEvent.setup()
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url === '/auth/me') throw new Error('no active session')
      return { data: { csrfToken: 'csrf-login' } } as never
    })
    vi.spyOn(api, 'post').mockResolvedValue({ data: { user: { id: 'admin-1', email: 'admin@example.com', firstName: 'System', lastName: 'Admin', role: 'ADMIN', departmentId: null, profilePhotoPath: null }, csrfToken: 'csrf-login' } } as never)

    render(<App />)
    await user.type(await screen.findByLabelText('E-posta adresi'), 'admin@example.com')
    await user.type(screen.getByLabelText('Şifre'), 'Test1234')
    await user.click(screen.getByRole('button', { name: 'Giriş yap' }))

    await screen.findByRole('heading', { name: 'Yönetim çalışma alanı' })
    expect(window.location.pathname).toBe('/dashboard')
  })

  it('deduplicates student dashboard fetches across AuthenticatedLayout and student route navigations', async () => {
    const user = userEvent.setup()
    let dashboardRequests = 0
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url === '/student/dashboard') {
        dashboardRequests += 1
        return {
          data: {
            activeInternship: null,
            history: [],
            announcements: [],
            upcomingCalendar: { terms: [], holidays: [], activeWindow: null },
          },
        } as never
      }
      if (url.startsWith('/student/internships')) {
        return { data: { items: [], total: 0, page: 1, pageSize: 10, totalPages: 1 } } as never
      }
      if (url === '/student/calendar') {
        return { data: { terms: [], holidays: [], activeWindow: null } } as never
      }
      return { data: {} } as never
    })

    window.history.pushState({}, '', '/student/dashboard')
    render(<App isAuthenticated role="STUDENT" />)

    expect(await screen.findByRole('heading', { name: 'Öğrenci Paneli' })).toBeVisible()
    expect(dashboardRequests).toBe(1)

    await user.click(screen.getByRole('link', { name: 'Stajlarım' }))
    expect(await screen.findByRole('heading', { name: 'Stajlarım' })).toBeVisible()
    expect(dashboardRequests).toBe(1)

    await user.click(screen.getByRole('link', { name: /Takvim/i }))
    expect(await screen.findByRole('heading', { name: /Takvim/i })).toBeVisible()
    expect(dashboardRequests).toBe(1)
  })
})
