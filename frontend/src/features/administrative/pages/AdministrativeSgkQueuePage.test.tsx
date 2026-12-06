import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { AdministrativeSgkQueuePage } from './AdministrativeSgkQueuePage'

const mocks = vi.hoisted(() => ({ downloadBlob: vi.fn() }))

vi.mock('../../../lib/download-blob', () => ({ downloadBlob: mocks.downloadBlob }))

vi.mock('../components/SgkProcessingModal', () => ({
  SgkProcessingModal: (props: {
    open: boolean
    row: { id: string } | null
    onClose: () => void
    onSuccess: () => Promise<void>
  }) => props.open ? (
    <div data-testid="sgk-processing-modal" data-row-id={props.row?.id}>
      <button onClick={props.onClose}>Close SGK modal</button>
      <button onClick={() => void props.onSuccess()}>Complete SGK processing</button>
    </div>
  ) : null,
}))

function CurrentSearch() {
  const location = useLocation()
  return <output aria-label="current search">{location.search}</output>
}

function renderPage(initialEntry = '/?status=PENDING') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  const view = render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <AdministrativeSgkQueuePage />
        <CurrentSearch />
      </MemoryRouter>
    </QueryClientProvider>,
  )

  return { ...view, queryClient }
}

describe('AdministrativeSgkQueuePage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    mocks.downloadBlob.mockReset()
  })

  it('requests server-side filtered SGK rows by search and status and supports >200 totals', async () => {
    const get = vi.spyOn(api, 'get').mockImplementation(async (_url, config) => {
      const params = (config as { params?: { page?: number; search?: string; status?: string } })?.params
      if (params?.search === 'TEKNOLOJİ') {
        return {
          data: {
            items: [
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
            ],
            total: 1,
            page: 1,
            pageSize: 15,
          },
        } as never
      }
      return {
        data: {
          items: [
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
          total: 250,
          page: params?.page ?? 1,
          pageSize: 15,
        },
      } as never
    })

    renderPage()

    expect(await screen.findByRole('row', { name: /İpek Student/ })).toBeVisible()
    expect(get).toHaveBeenCalledWith('/sgk', {
      params: { page: 1, pageSize: 15, status: 'PENDING' },
    })
    expect(screen.getByRole('row', { name: /Bora Student/ })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Sayfa 17' })).toBeVisible()

    fireEvent.change(screen.getByPlaceholderText('Öğrenci adı, no veya firma ara…'), {
      target: { value: 'TEKNOLOJİ' },
    })

    await waitFor(() =>
      expect(get).toHaveBeenCalledWith('/sgk', {
        params: { page: 1, pageSize: 15, search: 'TEKNOLOJİ', status: 'PENDING' },
      }),
    )
    expect(await screen.findByRole('row', { name: /İpek Student/ })).toBeVisible()
    await waitFor(() => expect(screen.queryByRole('row', { name: /Bora Student/ })).not.toBeInTheDocument())
    expect(screen.getByRole('combobox', { name: 'Durum' })).toHaveValue('PENDING')
  })

  it('filters by the selected status via server parameters and synchronizes URL parameters', async () => {
    const get = vi.spyOn(api, 'get').mockImplementation(async (_url, config) => {
      const status = (config as { params?: { status?: string } })?.params?.status
      if (status === 'SUBMITTED') {
        return {
          data: {
            items: [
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
            ],
            total: 1,
            page: 1,
            pageSize: 15,
          },
        } as never
      }
      return {
        data: {
          items: [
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
          ],
          total: 1,
          page: 1,
          pageSize: 15,
        },
      } as never
    })

    renderPage()

    expect(await screen.findByRole('row', { name: /Pending Student/ })).toBeVisible()
    expect(screen.queryByRole('row', { name: /Submitted Student/ })).not.toBeInTheDocument()

    fireEvent.change(screen.getByRole('combobox', { name: 'Durum' }), {
      target: { value: 'SUBMITTED' },
    })

    await waitFor(() =>
      expect(get).toHaveBeenCalledWith('/sgk', {
        params: { page: 1, pageSize: 15, status: 'SUBMITTED' },
      }),
    )
    expect(await screen.findByRole('row', { name: /Submitted Student/ })).toBeVisible()
    await waitFor(() => expect(screen.queryByRole('row', { name: /Pending Student/ })).not.toBeInTheDocument())
    expect(screen.getByLabelText('current search')).toHaveTextContent('?status=SUBMITTED&page=1')
  })

  it('keeps active rows complete while retaining their document actions', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: [{
        id: 'active-1',
        internshipId: 'internship-1',
        studentName: 'Active Student',
        studentNumber: '2026003',
        companyName: 'Example Ltd',
        status: 'ACTIVE',
        documentPath: '/documents/sgk.pdf',
      }],
    } as never)

    renderPage('/?status=ACTIVE')

    const row = await screen.findByRole('row', { name: /Active Student/ })
    expect(within(row).getByText('Tamamlandı')).toBeVisible()
    expect(within(row).queryByRole('button', { name: 'SGK Kaydını Tamamla' })).not.toBeInTheDocument()
    expect(within(row).getByRole('button', { name: 'Görüntüle' })).toBeVisible()
    expect(within(row).getByRole('button', { name: 'Belgeyi İndir' })).toBeVisible()
  })

  it('exports the current queue to the existing Excel filename', async () => {
    const workbook = new Blob(['workbook'])
    const get = vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/sgk') {
        return { data: [{ id: 'pending-1', internshipId: 'internship-1', studentName: 'Pending Student', status: 'PENDING' }] } as never
      }
      if (url === '/admin-staff/sgk/export') return { data: workbook } as never
      return { data: [] } as never
    })

    renderPage()
    await screen.findByRole('row', { name: /Pending Student/ })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'SGK Listesini İndir (Excel)' }))
      await waitFor(() =>
        expect(get).toHaveBeenCalledWith('/admin-staff/sgk/export', {
          responseType: 'blob',
        }),
      )
    })
    expect(mocks.downloadBlob).toHaveBeenCalledWith(workbook, 'KTUN_SGK_Kuyrugu.xlsx')
  })

  it('restores the Excel action without feedback when export fails', async () => {
    const get = vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/sgk') {
        return { data: [{ id: 'pending-1', internshipId: 'internship-1', studentName: 'Pending Student', status: 'PENDING' }] } as never
      }
      if (url === '/admin-staff/sgk/export') throw new Error('export unavailable')
      return { data: [] } as never
    })

    renderPage()
    await screen.findByRole('row', { name: /Pending Student/ })
    const button = screen.getByRole('button', { name: 'SGK Listesini İndir (Excel)' })
    fireEvent.click(button)

    await waitFor(() => expect(get).toHaveBeenCalledWith('/admin-staff/sgk/export', {
      responseType: 'blob',
    }))
    await waitFor(() => expect(button).not.toBeDisabled())
    expect(mocks.downloadBlob).not.toHaveBeenCalled()
    expect(screen.queryByText('export unavailable')).not.toBeInTheDocument()
  })

  it('downloads an SGK document with the existing sanitized filename', async () => {
    const document = new Blob(['document'])
    const get = vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/sgk') {
        return { data: [{ id: 'active-1', internshipId: 'internship-1', studentName: 'Ada Student', status: 'ACTIVE', documentPath: '/documents/sgk.pdf' }] } as never
      }
      if (url === '/sgk/active-1/document') return { data: document } as never
      return { data: [] } as never
    })

    renderPage('/?status=ACTIVE')
    const row = await screen.findByRole('row', { name: /Ada Student/ })
    fireEvent.click(within(row).getByRole('button', { name: 'Belgeyi İndir' }))

    await waitFor(() =>
      expect(get).toHaveBeenCalledWith('/sgk/active-1/document', {
        responseType: 'blob',
      }),
    )
    expect(mocks.downloadBlob).toHaveBeenCalledWith(document, 'SGK_Ise_Giris_Ada_Student.pdf')
  })

  it('keeps the row and gives no new feedback when a document download fails', async () => {
    const get = vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/sgk') {
        return { data: [{ id: 'active-1', internshipId: 'internship-1', studentName: 'Ada Student', status: 'ACTIVE', documentPath: '/documents/sgk.pdf' }] } as never
      }
      if (url === '/sgk/active-1/document') throw new Error('document unavailable')
      return { data: [] } as never
    })

    renderPage('/?status=ACTIVE')
    const row = await screen.findByRole('row', { name: /Ada Student/ })
    fireEvent.click(within(row).getByRole('button', { name: 'Belgeyi İndir' }))

    await waitFor(() => expect(get).toHaveBeenCalledWith('/sgk/active-1/document', {
      responseType: 'blob',
    }))
    expect(screen.getByRole('row', { name: /Ada Student/ })).toBeVisible()
    expect(mocks.downloadBlob).not.toHaveBeenCalled()
    expect(screen.queryByText('document unavailable')).not.toBeInTheDocument()
  })

  it('opens the completion modal for the selected queue row and refreshes SGK on success', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: [{ id: 'pending-1', internshipId: 'internship-1', studentName: 'Pending Student', status: 'PENDING' }],
    } as never)

    const { queryClient } = renderPage()
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries').mockResolvedValue(undefined)
    const row = await screen.findByRole('row', { name: /Pending Student/ })
    fireEvent.click(within(row).getByRole('button', { name: 'SGK Kaydını Tamamla' }))

    expect(await screen.findByTestId('sgk-processing-modal')).toHaveAttribute('data-row-id', 'pending-1')
    fireEvent.click(screen.getByRole('button', { name: 'Complete SGK processing' }))

    await waitFor(() => expect(invalidateQueries).toHaveBeenCalledTimes(1))
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['sgk'] })
  })
})
