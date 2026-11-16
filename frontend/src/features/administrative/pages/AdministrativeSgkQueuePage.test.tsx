import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { AdministrativeSgkQueuePage } from './AdministrativeSgkQueuePage'

vi.mock('../components/SgkProcessingModal', () => ({
  SgkProcessingModal: () => null,
}))

function CurrentSearch() {
  const location = useLocation()
  return <output aria-label="current search">{location.search}</output>
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/?status=PENDING']}>
        <AdministrativeSgkQueuePage />
        <CurrentSearch />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('AdministrativeSgkQueuePage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('filters the current SGK status queue by the existing company search field', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({
      data: [
        {
          id: 'queue-1',
          internshipId: 'internship-1',
          studentName: 'İpek Student',
          studentNumber: '2026001',
          companyName: 'Örnek Teknoloji',
          startDate: '2026-06-01',
          endDate: '2026-07-01',
          status: 'PENDING',
        },
        {
          id: 'queue-2',
          internshipId: 'internship-2',
          studentName: 'Bora Student',
          studentNumber: '2026002',
          companyName: 'Başka Firma',
          startDate: '2026-06-01',
          endDate: '2026-07-01',
          status: 'PENDING',
        },
      ],
    } as never)

    renderPage()

    expect(await screen.findByRole('row', { name: /İpek Student/ })).toBeVisible()
    expect(get).toHaveBeenCalledWith('/sgk', { params: { pageSize: 200 } })
    expect(screen.getByRole('row', { name: /Bora Student/ })).toBeVisible()

    fireEvent.change(screen.getByPlaceholderText('Öğrenci adı, no veya firma ara…'), {
      target: { value: 'TEKNOLOJİ' },
    })

    expect(screen.getByRole('row', { name: /İpek Student/ })).toBeVisible()
    expect(screen.queryByRole('row', { name: /Bora Student/ })).not.toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Durum' })).toHaveValue('PENDING')
  })

  it('filters by the selected status and synchronizes the existing URL parameters', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: [
        {
          id: 'pending-1',
          internshipId: 'internship-1',
          studentName: 'Pending Student',
          studentNumber: '2026001',
          companyName: 'Example Ltd',
          startDate: '2026-06-01',
          endDate: '2026-07-01',
          status: 'PENDING',
        },
        {
          id: 'submitted-1',
          internshipId: 'internship-2',
          studentName: 'Submitted Student',
          studentNumber: '2026002',
          companyName: 'Example Ltd',
          startDate: '2026-06-01',
          endDate: '2026-07-01',
          status: 'SUBMITTED',
        },
        {
          id: 'active-1',
          internshipId: 'internship-3',
          studentName: 'Active Student',
          studentNumber: '2026003',
          companyName: 'Example Ltd',
          startDate: '2026-06-01',
          endDate: '2026-07-01',
          status: 'ACTIVE',
        },
      ],
    } as never)

    renderPage()

    expect(await screen.findByRole('row', { name: /Pending Student/ })).toBeVisible()
    expect(screen.queryByRole('row', { name: /Submitted Student/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('row', { name: /Active Student/ })).not.toBeInTheDocument()

    fireEvent.change(screen.getByRole('combobox', { name: 'Durum' }), {
      target: { value: 'SUBMITTED' },
    })

    expect(screen.getByRole('row', { name: /Submitted Student/ })).toBeVisible()
    expect(screen.queryByRole('row', { name: /Pending Student/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('row', { name: /Active Student/ })).not.toBeInTheDocument()
    expect(screen.getByLabelText('current search')).toHaveTextContent('?status=SUBMITTED&page=1')
  })
})
