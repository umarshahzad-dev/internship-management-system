import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { StudentInternshipsPage } from './StudentInternshipsPage'

function renderStudentInternshipsPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/student/internships']}>
        <Routes>
          <Route path="/student/internships" element={<StudentInternshipsPage />} />
          <Route path="/student/internships/:id" element={<h1>Internship detail route</h1>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function mockStudentInternshipRequests() {
  return vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
    if (url === '/student/dashboard') {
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
      return {
        data: {
          items: [
            {
              id: 'internship-1',
              status: 'ONGOING',
              startDate: '2026-06-01',
              endDate: '2026-07-01',
              company: { name: 'Example Company', isVerified: true, city: 'Konya' },
              createdAt: '2026-05-01',
            },
          ],
          total: 15,
        },
      } as never
    }
    return { data: {} } as never
  })
}

describe('StudentInternshipsPage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('shows the current list details and opens the existing detail route from a row', async () => {
    mockStudentInternshipRequests()
    renderStudentInternshipsPage()

    const row = await screen.findByRole('row', { name: /Example Company/ })
    expect(within(row).getByText('Doğrulanmış')).toBeVisible()
    expect(within(row).getByText('Konya')).toBeVisible()
    expect(within(row).getByText('ONGOING')).toBeVisible()
    expect(within(row).getByText('Devam Ediyor')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Yeni Staj Başlat' })).toBeVisible()

    fireEvent.click(row)
    expect(await screen.findByRole('heading', { name: 'Internship detail route' })).toBeVisible()
  })

  it('retains the current pagination range and requests the next page', async () => {
    const get = mockStudentInternshipRequests()
    renderStudentInternshipsPage()

    await screen.findByRole('row', { name: /Example Company/ })
    expect(screen.getByText('Toplam 15 kayıttan 1 - 10 arası gösteriliyor')).toBeVisible()
    const pageControls = screen.getByText('1 / 2').parentElement
    fireEvent.click(within(pageControls as HTMLElement).getAllByRole('button')[1])

    await waitFor(() => expect(get).toHaveBeenCalledWith('/student/internships?page=2&limit=10'))
    expect(await screen.findByText('2 / 2')).toBeVisible()
  })
})
