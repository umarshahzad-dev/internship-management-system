import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, useSearchParams } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ReadOnlyCatalogPage } from './ReadOnlyCatalogPage'

const mocks = vi.hoisted(() => ({
  fetchCatalog: vi.fn(),
}))

vi.mock('../api/catalogs', () => ({
  fetchReadOnlyCatalog: mocks.fetchCatalog,
}))

function CurrentSearchParams() {
  const [params] = useSearchParams()
  return <output data-testid="search-params">{params.toString()}</output>
}

function renderCatalog(initialEntry = '/catalog?sort=name&pageSize=1') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <ReadOnlyCatalogPage domain="companies" />
        <CurrentSearchParams />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('ReadOnlyCatalogPage', () => {
  beforeEach(() => {
    mocks.fetchCatalog.mockReset()
  })

  it('loads the selected catalog and displays its configured columns', async () => {
    mocks.fetchCatalog.mockResolvedValue([
      { id: 'company-1', name: 'KTUN Teknoloji', city: 'Konya' },
    ])

    renderCatalog()

    expect(await screen.findByText('KTUN Teknoloji')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Firmalar' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Firma adı' })).toBeInTheDocument()
    expect(mocks.fetchCatalog).toHaveBeenCalledWith('/companies')
  })

  it('preserves Turkish numeric sorting and URL-backed pagination', async () => {
    mocks.fetchCatalog.mockResolvedValue([
      { id: 'company-10', name: 'Firma 10' },
      { id: 'company-2', name: 'Firma 2' },
    ])

    renderCatalog()

    expect(await screen.findByText('Firma 2')).toBeInTheDocument()
    expect(screen.queryByText('Firma 10')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Sonraki sayfa' }))

    expect(await screen.findByText('Firma 10')).toBeInTheDocument()
    expect(screen.getByTestId('search-params')).toHaveTextContent('page=2')
  })

  it('shows an empty-result message for a search with no matching rows', async () => {
    mocks.fetchCatalog.mockResolvedValue([{ id: 'company-1', name: 'KTUN Teknoloji' }])

    renderCatalog('/catalog')
    await screen.findByText('KTUN Teknoloji')
    fireEvent.change(screen.getByRole('searchbox', { name: 'Ara' }), {
      target: { value: 'bulunmayan' },
    })

    await waitFor(() => expect(screen.getByText('Sonuç bulunamadı')).toBeInTheDocument())
  })
})
