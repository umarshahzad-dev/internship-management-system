import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { StudentCompaniesPage } from './StudentCompaniesPage'

const company = {
  id: 'company-1',
  name: 'Example Company',
  taxNumber: '1234567890',
  sgkNumber: 'SGK-123',
  city: 'Konya',
  address: 'Campus Street 1',
  industry: 'Software',
  contactPhone: '+90 332 123 45 67',
  contactEmail: 'contact@example.test',
  website: 'example.test',
  isVerified: true,
}

describe('StudentCompaniesPage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('shows company details and keeps the existing website URL fallback', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: { items: [company], total: 1, page: 1, limit: 12, meta: { total: 1, page: 1, limit: 12, totalPages: 1 } },
    } as never)
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={queryClient}>
        <StudentCompaniesPage />
      </QueryClientProvider>,
    )

    fireEvent.click(await screen.findByText('Example Company'))

    expect(screen.getByText('Vergi Kimlik No:')).toBeVisible()
    expect(screen.getByText('1234567890')).toBeVisible()
    expect(screen.getByText('SGK-123')).toBeVisible()
    expect(screen.getByRole('link', { name: 'contact@example.test' })).toHaveAttribute(
      'href',
      'mailto:contact@example.test',
    )
    expect(screen.getByRole('link', { name: 'example.test' })).toHaveAttribute(
      'href',
      'https://example.test',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Kapat' }))
    expect(screen.queryByText('Vergi Kimlik No:')).not.toBeInTheDocument()
  })
})
