import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { AdminReportsPage } from './AdminReportsPage'

const { mockDownloadBlob } = vi.hoisted(() => ({ mockDownloadBlob: vi.fn() }))
vi.mock('../../../lib/download-blob', () => ({ downloadBlob: mockDownloadBlob }))

function renderAdminReportsPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <AdminReportsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('AdminReportsPage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    mockDownloadBlob.mockReset()
  })

  it('preserves scope-dependent filters, export requests, and filenames', async () => {
    const blob = new Blob(['report'])
    const get = vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/reports/summary') {
        return { data: { totalApplications: 10, pendingApplications: 3, completedApplications: 4 } } as never
      }
      if (url === '/departments') {
        return { data: [{ id: 'department-1', name: 'Bilgisayar Mühendisliği' }] } as never
      }
      if (url === '/admin/historical-terms') {
        return {
          data: [{ id: 'term-1', name: '2025 Bahar', totalApplications: 18, archivedAt: '2025-07-01T00:00:00.000Z' }],
        } as never
      }
      if (url === '/admin/reports/historical/term-1') return { data: blob } as never
      if (url === '/reports/export') return { data: blob } as never
      return { data: {} } as never
    })

    renderAdminReportsPage()
    await screen.findByText('Toplam Başvuru')
    expect(screen.getByText('10')).toBeVisible()
    expect(screen.getByText('3')).toBeVisible()
    expect(screen.getByText('4')).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: /Sadece Stajlar/ }))
    expect(screen.getByLabelText('Staj Durumu')).toBeEnabled()
    expect(screen.getByLabelText('Kullanıcı Rolü')).toBeDisabled()
    fireEvent.change(screen.getByLabelText('Bölüm Filtresi'), { target: { value: 'department-1' } })
    fireEvent.change(screen.getByLabelText('Staj Durumu'), { target: { value: 'ONGOING' } })
    fireEvent.click(screen.getByRole('button', { name: 'CSV (.csv)' }))
    fireEvent.click(screen.getByRole('button', { name: 'Raporu Oluştur ve İndir' }))

    await waitFor(() => expect(get).toHaveBeenCalledWith('/reports/export', {
      params: { type: 'internships', format: 'csv', departmentId: 'department-1', status: 'ONGOING' },
      responseType: 'blob',
    }))
    expect(mockDownloadBlob).toHaveBeenLastCalledWith(
      blob,
      `KTUN_IMAS_INTERNSHIPS_Rapor_${new Date().toISOString().slice(0, 10)}.csv`,
    )

    fireEvent.click(screen.getByRole('button', { name: /Sadece Kullanıcılar/ }))
    expect(screen.getByLabelText('Staj Durumu')).toBeDisabled()
    expect(screen.getByLabelText('Kullanıcı Rolü')).toBeEnabled()
    fireEvent.change(screen.getByLabelText('Kullanıcı Rolü'), { target: { value: 'ACADEMIC' } })
    fireEvent.click(screen.getByRole('button', { name: 'Raporu Oluştur ve İndir' }))

    await waitFor(() => expect(get).toHaveBeenLastCalledWith('/reports/export', {
      params: { type: 'users', format: 'csv', departmentId: 'department-1', role: 'ACADEMIC' },
      responseType: 'blob',
    }))
    expect(mockDownloadBlob).toHaveBeenLastCalledWith(
      blob,
      `KTUN_IMAS_USERS_Rapor_${new Date().toISOString().slice(0, 10)}.csv`,
    )

    expect(screen.getByText('2025 Bahar')).toBeVisible()
    expect(screen.getByText('18')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Excel İndir' }))
    await waitFor(() => expect(get).toHaveBeenCalledWith('/admin/reports/historical/term-1', {
      responseType: 'blob',
    }))
    expect(mockDownloadBlob).toHaveBeenLastCalledWith(
      blob,
      'KTUN_IMAS_Rapor_Arsiv_2025-Bahar.xlsx',
    )
  })

  it('omits status and role filters when exporting companies after they were selected', async () => {
    const blob = new Blob(['companies'])
    const get = vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/reports/summary') return { data: {} } as never
      if (url === '/departments') return { data: [{ id: 'department-1', name: 'Computer Science' }] } as never
      if (url === '/admin/historical-terms') return { data: [] } as never
      if (url === '/reports/export') return { data: blob } as never
      return { data: {} } as never
    })

    renderAdminReportsPage()
    await screen.findByText('Toplam Başvuru')

    fireEvent.change(screen.getByLabelText('Bölüm Filtresi'), { target: { value: 'department-1' } })
    fireEvent.change(screen.getByLabelText('Staj Durumu'), { target: { value: 'ONGOING' } })
    fireEvent.change(screen.getByLabelText('Kullanıcı Rolü'), { target: { value: 'ACADEMIC' } })
    fireEvent.click(screen.getByRole('button', { name: /Sadece Firmalar/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Raporu Oluştur ve İndir' }))

    await waitFor(() => expect(get).toHaveBeenCalledWith('/reports/export', {
      params: { type: 'companies', format: 'xlsx', departmentId: 'department-1' },
      responseType: 'blob',
    }))
    expect(mockDownloadBlob).toHaveBeenLastCalledWith(
      blob,
      `KTUN_IMAS_COMPANIES_Rapor_${new Date().toISOString().slice(0, 10)}.xlsx`,
    )
  })

  it('logs export failures and restores the export button without downloading', async () => {
    const error = new Error('report export failed')
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/reports/summary') return { data: {} } as never
      if (url === '/departments') return { data: [] } as never
      if (url === '/admin/historical-terms') return { data: [] } as never
      if (url === '/reports/export') throw error
      return { data: {} } as never
    })

    renderAdminReportsPage()
    await screen.findByText('Toplam Başvuru')
    const exportButton = screen.getByRole('button', { name: 'Raporu Oluştur ve İndir' })
    fireEvent.click(exportButton)

    await waitFor(() => expect(logError).toHaveBeenCalledWith('Export failed', error))
    expect(exportButton).toBeEnabled()
    expect(mockDownloadBlob).not.toHaveBeenCalled()
  })

  it('logs historical download failures without attempting to save a file', async () => {
    const error = new Error('archive download failed')
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/reports/summary') return { data: {} } as never
      if (url === '/departments') return { data: [] } as never
      if (url === '/admin/historical-terms') {
        return { data: [{ id: 'term-1', name: '2025 Bahar', totalApplications: 18, archivedAt: '2025-07-01' }] } as never
      }
      if (url === '/admin/reports/historical/term-1') throw error
      return { data: {} } as never
    })

    renderAdminReportsPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Excel İndir' }))

    await waitFor(() => expect(logError).toHaveBeenCalledWith('Historical report download failed', error))
    expect(mockDownloadBlob).not.toHaveBeenCalled()
  })
})
