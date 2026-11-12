import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AdministrativeDashboardPage } from './AdministrativeDashboardPage'

const mocks = vi.hoisted(() => ({ fetchRows: vi.fn() }))

vi.mock('../../sgk/api/sgk', () => ({
  fetchAdministrativeSgkRows: mocks.fetchRows,
}))

vi.mock('../components/SgkProcessingModal', () => ({
  SgkProcessingModal: () => null,
}))

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <AdministrativeDashboardPage />
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

describe('AdministrativeDashboardPage metrics', () => {
  afterEach(() => vi.restoreAllMocks())

  it('keeps the existing pending, ongoing, and next-14-day counts', async () => {
    mocks.fetchRows.mockResolvedValue([
      {
        id: 'pending',
        studentName: 'Pending Student',
        status: 'PENDING',
        endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: 'ongoing',
        studentName: 'Active Ongoing Student',
        status: 'ACTIVE',
        internshipStatus: 'ONGOING',
        endDate: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: 'approved-sgk',
        studentName: 'Approved SGK Student',
        status: 'ACTIVE',
        internshipStatus: 'APPROVED_PENDING_SGK',
        endDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString(),
      },
    ])

    renderPage()

    expect(await screen.findByText('Pending Student')).toBeVisible()
    expect(screen.getByText('Approved SGK Student')).toBeVisible()
    expect(screen.queryByText('Active Ongoing Student')).not.toBeInTheDocument()
    expect(screen.getByText('SGK Bekleyen').parentElement?.parentElement).toHaveTextContent('2')
    expect(screen.getByText('Aktif Stajlar').parentElement?.parentElement).toHaveTextContent('1')
    expect(screen.getByText('Yaklaşan Bitişler').parentElement?.parentElement).toHaveTextContent('1')
    expect(mocks.fetchRows).toHaveBeenCalledWith(100)
  })
})
