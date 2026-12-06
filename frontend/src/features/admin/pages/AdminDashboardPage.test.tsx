import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { AdminDepartmentProvider } from '../../departments/department-context'
import { AdminDashboardPage } from './AdminDashboardPage'

const summary = {
  term: { id: 'term-1', name: '2026-2027 Güz' },
  kpis: { totalApplications: 1245, pendingSgk: 14, activeInternships: 482, completed: 615, activeCompanies: 68, pendingActions: 53, rejectedOrRevision: 13, activeUsers: 340 },
  statusDistribution: [{ status: 'DRAFT', label: 'Öğrenci Başvuru Taslağı', count: 84 }],
  departmentDistribution: [{ departmentId: 'dep-1', name: 'Bilgisayar Mühendisliği', total: 290, active: 115, completed: 142 }],
  departmentDistributionTotals: { total: 290, active: 115, completed: 142 },
  warnings: [], activePipelinePercentage: 92.4, totalFiles: 1245, lastSyncAt: new Date().toISOString(),
}

describe('AdminDashboardPage', () => {
  afterEach(() => {
    window.sessionStorage.clear()
    vi.restoreAllMocks()
  })

  it('uses URL department scope before context and updates requests when the selection changes', async () => {
    const user = userEvent.setup()
    const get = vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url === '/departments') {
        return {
          data: [
            { id: 'dep-url', name: 'URL Bölümü' },
            { id: 'dep-context', name: 'Kayıtlı Bölüm' },
            { id: 'dep-next', name: 'Yeni Bölüm' },
          ],
        } as never
      }
      if (url === '/admin/dashboard-summary') return { data: summary } as never
      return { data: [] } as never
    })
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <MemoryRouter initialEntries={['/dashboard?departmentId=dep-url']}>
        <QueryClientProvider client={client}>
          <AdminDepartmentProvider initialDepartmentId="dep-context">
            <AdminDashboardPage />
          </AdminDepartmentProvider>
        </QueryClientProvider>
      </MemoryRouter>,
    )

    const scope = await screen.findByLabelText('Bölüm kapsamı:')
    await screen.findByRole('option', { name: 'URL Bölümü' })
    expect(scope).toHaveValue('dep-url')
    await waitFor(() => {
      expect(get).toHaveBeenCalledWith('/admin/dashboard-summary', {
        params: { departmentId: 'dep-url' },
      })
    })

    await user.selectOptions(scope, 'dep-next')
    expect(scope).toHaveValue('dep-next')
    await waitFor(() => {
      expect(get).toHaveBeenCalledWith('/admin/dashboard-summary', {
        params: { departmentId: 'dep-next' },
      })
    })

    await user.selectOptions(scope, '')
    expect(scope).toHaveValue('')
    await waitFor(() => {
      expect(get).toHaveBeenCalledWith('/admin/dashboard-summary', { params: undefined })
    })
  })

  it('renders eight clickable KPI cards from the dashboard summary', async () => {
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url === '/departments') return { data: [] } as never
      if (url === '/admin/dashboard-summary') return { data: summary } as never
      return { data: [] } as never
    })
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<MemoryRouter><QueryClientProvider client={client}><AdminDepartmentProvider><AdminDashboardPage /></AdminDepartmentProvider></QueryClientProvider></MemoryRouter>)

    expect((await screen.findAllByText('TOPLAM BAŞVURU'))[0]).toBeVisible()
    expect(screen.getByText('Öğrenci Başvuru Taslağı')).toBeVisible()
    expect(screen.getByText('84')).toBeVisible()
    expect(screen.getByText(/Aktif Pipeline Yükü:/)).toHaveTextContent('%92.4')
    expect(screen.getByText('Bilgisayar Mühendisliği')).toBeVisible()
    expect(screen.getByRole('link', { name: /Bölüm Detay Raporunu Görüntüle/ })).toHaveAttribute(
      'href',
      '/departments',
    )
    for (const label of ['SGK BEKLEYEN', 'AKTİF STAJLAR', 'TAMAMLANAN', 'AKTİF FİRMA SAYISI', 'İŞLEM BEKLEYEN', 'REDDEDİLEN BAŞVURU', 'SİSTEM KULLANICI SAYISI']) expect(screen.getAllByText(label)[0]).toBeVisible()
    expect(screen.queryByText('KAYITLI FİRMA SAYISI')).not.toBeInTheDocument()
    expect(screen.queryByText('SİSTEM KULLANICI SAYISI')).toBeVisible()
    expect(screen.getAllByRole('link')).toEqual(expect.arrayContaining([expect.objectContaining({ href: expect.stringContaining('/admin/internships') })]))
  })

  it('renders warnings only when the backend returns them', async () => {
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url === '/departments') return { data: [] } as never
      if (url === '/admin/dashboard-summary') return { data: { ...summary, warnings: ['SGK girişi için bekleyen 14 başvuru var.'] } } as never
      return { data: [] } as never
    })
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<MemoryRouter><QueryClientProvider client={client}><AdminDepartmentProvider><AdminDashboardPage /></AdminDepartmentProvider></QueryClientProvider></MemoryRouter>)

    expect(await screen.findByText('SGK girişi için bekleyen 14 başvuru var.')).toBeVisible()
    expect(screen.getByText('YÜKSEK ÖNCELİK')).toBeVisible()
  })

  it('shows at most five archived terms while reporting the full archive count', async () => {
    const terms = Array.from({ length: 6 }, (_, index) => ({
      id: `term-${index + 1}`,
      name: `Term ${index + 1}`,
      totalApplications: index + 10,
      archivedAt: '2026-09-01',
    }))
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url === '/departments') return { data: [] } as never
      if (url === '/admin/dashboard-summary') return { data: summary } as never
      if (url === '/admin/historical-terms') return { data: terms } as never
      return { data: [] } as never
    })
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<MemoryRouter><QueryClientProvider client={client}><AdminDepartmentProvider><AdminDashboardPage /></AdminDepartmentProvider></QueryClientProvider></MemoryRouter>)

    expect(await screen.findByText('Term 1')).toBeVisible()
    expect(screen.getByText('Term 5')).toBeVisible()
    expect(screen.queryByText('Term 6')).not.toBeInTheDocument()
    expect(screen.getByText('Toplam Kayıt: 6 Akademik Yarıyıl')).toBeVisible()
    expect(screen.getAllByRole('button', { name: 'İndir' })).toHaveLength(5)
  })

  it('keeps the current legacy dashboard-summary fallbacks', async () => {
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url === '/departments') return { data: [] } as never
      if (url === '/admin/dashboard-summary') {
        return {
          data: {
            totalInternships: 77,
            pendingInternships: 8,
            activeInternships: 22,
            completedInternships: 40,
            byStatus: { ONGOING: 4, REJECTED: 3 },
            byDepartment: [
              { departmentId: 'dep-legacy', departmentName: 'Eski Bölüm', count: 77 },
            ],
          },
        } as never
      }
      return { data: [] } as never
    })
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <MemoryRouter>
        <QueryClientProvider client={client}>
          <AdminDepartmentProvider>
            <AdminDashboardPage />
          </AdminDepartmentProvider>
        </QueryClientProvider>
      </MemoryRouter>,
    )

    expect((await screen.findAllByText('77')).length).toBeGreaterThan(0)
    expect(screen.getByText('8')).toBeVisible()
    expect(screen.getByText('22')).toBeVisible()
    expect(screen.getByText('40')).toBeVisible()
    expect(screen.getByText('ONGOING')).toBeVisible()
    expect(screen.getByText('REJECTED')).toBeVisible()
    expect(screen.getByText('Eski Bölüm')).toBeVisible()
    expect(screen.getByText('Aktif dönem')).toBeVisible()
  })
})
