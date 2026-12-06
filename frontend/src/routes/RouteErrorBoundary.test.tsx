import { lazy, Suspense } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { isChunkLoadError } from './chunk-load-error'
import { RouteErrorBoundary } from './RouteErrorBoundary'

describe('RouteErrorBoundary dynamic chunk failure handling', () => {
  it('identifies dynamic chunk-load errors accurately', () => {
    expect(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: /assets/Page-123.js'))).toBe(true)
    expect(isChunkLoadError(new Error('Importing a module script failed.'))).toBe(true)
    expect(isChunkLoadError(new Error('Validation failed'))).toBe(false)
  })

  it('catches rejected lazy route imports and renders chunk recovery guidance with reload action', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const BrokenLazyRoute = lazy(() =>
      Promise.reject(new TypeError('Failed to fetch dynamically imported module: /assets/StudentPage.js')),
    )

    render(
      <MemoryRouter>
        <RouteErrorBoundary key="/student/dashboard">
          <Suspense fallback={<p>Yükleniyor</p>}>
            <BrokenLazyRoute />
          </Suspense>
        </RouteErrorBoundary>
      </MemoryRouter>,
    )

    expect(await screen.findByRole('heading', { name: 'Bir hata oluştu' })).toBeVisible()
    expect(screen.getByText(/yeni bir sürümü yayınlandı/i)).toBeVisible()
    expect(screen.getByRole('button', { name: 'Sayfayı yenile' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Tekrar dene' })).toBeVisible()
    consoleError.mockRestore()
  })
})
