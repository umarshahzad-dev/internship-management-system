import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  DocumentTitle,
  ForbiddenPage,
  MaintenancePage,
  NotFoundPage,
  PublicRoutePage,
  RouteErrorPage,
  RoutePage,
} from './pages'

describe('route page presentations', () => {
  it('sets the application document title', () => {
    render(<DocumentTitle title="Test page" />)

    expect(document.title).toBe('Test page | KTÜN IMAS')
  })

  it('shows the default route-page description and permission-aware message', () => {
    render(<RoutePage title="Test page" />)

    expect(screen.getByRole('heading', { name: 'Test page' })).toBeVisible()
    expect(
      screen.getByText(
        'Bu çalışma alanı ilgili iş akışı hazır olduğunda burada görüntülenecektir.',
      ),
    ).toBeVisible()
    expect(
      screen.getByText('İçerik ve işlemler yetkinize göre gösterilecektir.'),
    ).toBeVisible()
  })

  it('renders a public route within the public layout', () => {
    render(<PublicRoutePage title="Public page" description="Public details" />)

    expect(screen.getByTestId('public-layout')).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Public page' })).toBeVisible()
    expect(screen.getByText('Public details')).toBeVisible()
    expect(screen.getByText('Konya Teknik Üniversitesi')).toBeVisible()
  })

  it('keeps the existing forbidden, not-found, error, and maintenance presentations', () => {
    const forbidden = render(<ForbiddenPage />)
    expect(screen.getByRole('alert', { name: 'Erişim yetkiniz yok' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Yetki gerekli' })).toBeVisible()
    forbidden.unmount()

    const missing = render(<NotFoundPage />)
    expect(screen.getByRole('heading', { name: 'Sayfa bulunamadı (404)' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Bağlantıyı kontrol edin' })).toBeVisible()
    missing.unmount()

    const error = render(<RouteErrorPage />)
    expect(screen.getByTestId('public-layout')).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Bir hata oluştu' })).toBeVisible()
    error.unmount()

    render(<MaintenancePage />)
    expect(screen.getByTestId('public-layout')).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Sistem şu anda bakımda' })).toBeVisible()
  })
})
