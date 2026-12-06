import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { AcademicCompaniesPage } from './AcademicCompaniesPage'

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <AcademicCompaniesPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('AcademicCompaniesPage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('preserves the paged company request and trims the search value', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        items: [{ id: 'company-1', name: 'Example Company', taxNumber: '123', sgkNumber: null, city: 'Konya' }],
        total: 1,
        page: 1,
        limit: 15,
      },
    } as never)

    renderPage()

    expect(await screen.findByText('Example Company')).toBeVisible()
    expect(get).toHaveBeenCalledWith('/academic/companies', {
      params: { search: undefined, page: 1, limit: 15 },
    })

    fireEvent.change(screen.getByPlaceholderText('Firma adı, vergi no veya şehir ara…'), {
      target: { value: '  ankara  ' },
    })

    await waitFor(() => {
      expect(get).toHaveBeenLastCalledWith('/academic/companies', {
        params: { search: 'ankara', page: 1, limit: 15 },
      })
    })
  })
})
