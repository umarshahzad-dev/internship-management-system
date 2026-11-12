import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../lib/api'
import { DomainListPage } from './DomainListPage'

describe('DomainListPage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches the configured endpoint and preserves search, sorting, and pagination behavior', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({
      data: [
        { id: 'domain-1', name: 'Beta', description: 'Second row' },
        { id: 'domain-2', name: 'Gamma', description: 'Third row' },
        { id: 'domain-3', name: 'Alpha', description: 'First row' },
      ],
    } as never)
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/domain?search=a&sortBy=name&pageSize=2']}>
          <DomainListPage
            title="Legacy domain list"
            description="Existing compatibility page"
            endpoint="/legacy-domain"
            queryKey={['domain', 'legacy']}
            columns={[{ key: 'name', header: 'Name' }]}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(await screen.findByRole('heading', { name: 'Legacy domain list' })).toBeVisible()
    expect(get).toHaveBeenCalledWith('/legacy-domain')
    expect(await screen.findByRole('table', { name: 'Legacy domain list' })).toBeVisible()
    expect(screen.getAllByRole('row').map((row) => row.textContent)).toEqual([
      'Name',
      'Alpha',
      'Beta',
    ])
    expect(screen.queryByText('Gamma')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sayfa 2' })).toBeInTheDocument()
  })
})
