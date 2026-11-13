import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import type { UpcomingCalendar } from '../types'
import { StudentCalendarPage } from './StudentCalendarPage'

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  return render(
    <QueryClientProvider client={queryClient}>
      <StudentCalendarPage />
    </QueryClientProvider>,
  )
}

function makeCalendar(): UpcomingCalendar {
  const now = new Date()
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  const tomorrow = new Date(now)
  tomorrow.setDate(now.getDate() + 1)

  return {
    terms: [
      {
        id: 'active-term',
        termName: 'Aktif Dönem',
        applicationStart: yesterday.toISOString(),
        applicationEnd: tomorrow.toISOString(),
        internshipStart: tomorrow.toISOString(),
        internshipEnd: tomorrow.toISOString(),
      },
      {
        id: 'closed-term',
        termName: 'Kapalı Dönem',
        applicationStart: '2020-01-01T00:00:00.000Z',
        applicationEnd: '2020-01-02T00:00:00.000Z',
        internshipStart: '2020-02-01T00:00:00.000Z',
        internshipEnd: '2020-02-02T00:00:00.000Z',
      },
    ],
    holidays: [{ id: 'holiday-1', name: 'Test Tatili', date: '2026-10-29T00:00:00.000Z' }],
    activeWindow: null,
  }
}

describe('StudentCalendarPage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('shows active and closed application periods and the holiday list', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: makeCalendar() } as never)

    renderPage()

    expect(await screen.findByText('Aktif Dönem')).toBeVisible()
    expect(screen.getByText('Kapalı Dönem')).toBeVisible()
    expect(screen.getByText('Aktif Başvuru Penceresi')).toBeVisible()
    expect(screen.getByText('Test Tatili')).toBeVisible()
  })

  it('shows the existing empty messages when there are no terms or holidays', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: { terms: [], holidays: [], activeWindow: null },
    } as never)

    renderPage()

    expect(await screen.findByText('Tanımlı staj dönemi bulunmuyor.')).toBeVisible()
    expect(screen.getByText('Tatil kaydı bulunmuyor.')).toBeVisible()
  })

  it('keeps the existing loading message while the request is pending', () => {
    vi.spyOn(api, 'get').mockImplementation(() => new Promise(() => {}) as never)

    renderPage()

    expect(screen.getByText('Takvim bilgileri yükleniyor...')).toBeVisible()
  })
})
