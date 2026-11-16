import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AdministrativeDashboardPage } from './AdministrativeDashboardPage'

const mocks = vi.hoisted(() => ({
  fetchRows: vi.fn(),
  modal: { open: false, row: null as { id: string } | null, onClose: vi.fn(), onSuccess: vi.fn() },
}))

vi.mock('../../sgk/api/sgk', () => ({
  fetchAdministrativeSgkRows: mocks.fetchRows,
}))

vi.mock('../components/SgkProcessingModal', () => ({
  SgkProcessingModal: (props: typeof mocks.modal) => {
    mocks.modal = props
    return props.open ? (
      <div data-testid="sgk-modal" data-row-id={props.row?.id}>
        <button onClick={props.onClose}>Close modal</button>
        <button onClick={() => void props.onSuccess()}>Complete SGK processing</button>
      </div>
    ) : null
  },
}))

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  const view = render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <AdministrativeDashboardPage />
      </QueryClientProvider>
    </MemoryRouter>,
  )

  return { ...view, queryClient }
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

  it('opens the SGK modal for the selected row and closes it on request', async () => {
    mocks.fetchRows.mockResolvedValue([
      { id: 'pending-row', studentName: 'Pending Student', status: 'PENDING' },
    ])

    renderPage()
    await screen.findByText('Pending Student')
    fireEvent.click(screen.getByRole('button', { name: 'SGK Kaydını Tamamla' }))

    expect(await screen.findByTestId('sgk-modal')).toHaveAttribute('data-row-id', 'pending-row')
    fireEvent.click(screen.getByRole('button', { name: 'Close modal' }))
    expect(screen.queryByTestId('sgk-modal')).not.toBeInTheDocument()
  })

  it('refreshes SGK and internship queries in the existing order after modal success', async () => {
    mocks.fetchRows.mockResolvedValue([
      { id: 'pending-row', studentName: 'Pending Student', status: 'PENDING' },
    ])

    const { queryClient } = renderPage()
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries').mockResolvedValue(undefined)
    await screen.findByText('Pending Student')
    fireEvent.click(screen.getByRole('button', { name: 'SGK Kaydını Tamamla' }))
    await screen.findByTestId('sgk-modal')
    fireEvent.click(screen.getByRole('button', { name: 'Complete SGK processing' }))

    await vi.waitFor(() => expect(invalidateQueries).toHaveBeenCalledTimes(2))
    expect(invalidateQueries.mock.calls.map(([filters]) => filters?.queryKey)).toEqual([
      ['sgk'],
      ['internships'],
    ])
  })
})
