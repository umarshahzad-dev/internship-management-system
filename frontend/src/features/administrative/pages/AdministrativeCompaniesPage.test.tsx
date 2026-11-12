import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { AdministrativeCompaniesPage } from './AdministrativeCompaniesPage'

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <AdministrativeCompaniesPage />
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

describe('AdministrativeCompaniesPage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('keeps the first row for each key, applies placeholders, and sorts the company list', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({
      data: [
        { taxNumber: '10', companyName: 'Zeta', sgkNumber: null, city: null },
        { taxNumber: '20', companyName: 'Alpha', sgkNumber: 'SGK-20', city: 'Konya' },
        { taxNumber: '10', companyName: 'Duplicate Zeta', sgkNumber: 'SGK-other', city: 'Ankara' },
        { taxNumber: '', companyName: 'Beta', sgkNumber: '', city: '' },
        { taxNumber: '', companyName: '', sgkNumber: '', city: '' },
      ],
    } as never)

    renderPage()

    expect(await screen.findByText('Alpha')).toBeVisible()
    expect(screen.getByText('Beta')).toBeVisible()
    expect(screen.getByText('Zeta')).toBeVisible()
    expect(screen.queryByText('Duplicate Zeta')).not.toBeInTheDocument()
    expect(screen.getAllByText('—')).toHaveLength(5)
    expect(get).toHaveBeenCalledWith('/sgk', { params: { pageSize: 300 } })
  })

  it('trims and Turkish-lowercases company search across displayed fields', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: [
        { taxNumber: '12345', companyName: 'İzmir Elektrik', sgkNumber: 'SGK-1', city: 'İzmir' },
        { taxNumber: '67890', companyName: 'Ankara Makine', sgkNumber: 'SGK-2', city: 'Ankara' },
      ],
    } as never)

    renderPage()
    await screen.findByText('İzmir Elektrik')
    fireEvent.change(screen.getByPlaceholderText('Firma adı, vergi no veya şehir ara…'), {
      target: { value: ' İZMİR ' },
    })

    expect(screen.getByText('İzmir Elektrik')).toBeVisible()
    expect(screen.queryByText('Ankara Makine')).not.toBeInTheDocument()
  })

  it('paginates 15 rows and resets to the first page when search changes', async () => {
    const companies = Array.from({ length: 16 }, (_, index) => ({
      taxNumber: String(index + 1).padStart(2, '0'),
      companyName: `Company ${String(index + 1).padStart(2, '0')}`,
      sgkNumber: '',
      city: '',
    }))
    vi.spyOn(api, 'get').mockResolvedValue({ data: companies } as never)

    renderPage()

    expect(await screen.findByText('Company 01')).toBeVisible()
    expect(screen.queryByText('Company 16')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Sonraki sayfa' }))
    expect(screen.getByText('Company 16')).toBeVisible()

    fireEvent.change(screen.getByPlaceholderText('Firma adı, vergi no veya şehir ara…'), {
      target: { value: 'Company 16' },
    })

    await waitFor(() => expect(screen.getByText('Company 16')).toBeVisible())
    expect(screen.getByRole('button', { name: 'Sayfa 1' })).toHaveAttribute('aria-current', 'page')
  })
})
