import { render, screen, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { AdminInternshipDetailPage } from './AdminInternshipDetailPage'
import { AdminInternshipsPage } from './AdminInternshipsPage'

function renderRoute(path: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/admin/internships" element={<AdminInternshipsPage />} />
          <Route path="/admin/internships/:id" element={<AdminInternshipDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('Admin internship read-only pages', () => {
  afterEach(() => vi.restoreAllMocks())

  it('shows existing list status labels and detail route', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        items: [{
          id: 'internship-1',
          studentName: 'Ada Student',
          studentNumber: '2024001',
          departmentName: 'Computer Engineering',
          companyName: 'Example Ltd',
          startDate: '2026-06-01',
          endDate: '2026-07-01',
          status: 'ONGOING',
          employerGrade: '',
          readOnly: true,
        }],
        total: 1,
      },
    } as never)

    renderRoute('/admin/internships')

    expect(await screen.findByText('Ada Student')).toBeInTheDocument()
    expect(within(screen.getByRole('table')).getByText('Aktif Devam Eden Staj')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Detay' })).toHaveAttribute(
      'href',
      '/admin/internships/internship-1',
    )
    expect(screen.getByText('Yönetici görünümü — salt okunur erişim.')).toBeInTheDocument()
  })

  it('loads the list using the current URL status, term, and page filters', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({
      data: { items: [], total: 0 },
    } as never)

    renderRoute('/admin/internships?status=ONGOING&term=current&page=2')

    expect(await screen.findByText('Kayıt bulunamadı')).toBeVisible()
    expect(get).toHaveBeenCalledWith('/admin/internships', {
      params: {
        status: 'ONGOING',
        term: 'current',
        page: 2,
        pageSize: 20,
      },
    })
  })

  it('loads the read-only detail at the existing id route', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        id: 'internship-1',
        studentName: 'Ada Student',
        studentNumber: '2024001',
        departmentName: 'Computer Engineering',
        companyName: 'Example Ltd',
        startDate: '2026-06-01',
        endDate: '2026-07-01',
        status: 'COMPLETED',
        employerGrade: '85',
        readOnly: true,
      },
    } as never)

    renderRoute('/admin/internships/internship-1')

    expect(await screen.findByText('Example Ltd')).toBeInTheDocument()
    expect(screen.getByText('Arşivlendi / Tamamlandı')).toBeInTheDocument()
    expect(screen.getByText('İşveren notu')).toBeInTheDocument()
    expect(screen.getByText('85')).toBeInTheDocument()
    expect(screen.getByText('Akademik not')).toBeInTheDocument()
    expect(screen.getByText('N/A')).toBeInTheDocument()
    expect(get).toHaveBeenCalledWith('/admin/internships/internship-1')
    expect(screen.getByText(/Günlük kayıtlar, belgeler ve işveren değerlendirmesi/)).toBeInTheDocument()
  })
})
