import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { AdministrativeInternshipsPage } from './AdministrativeInternshipsPage'

const { mockDownloadBlob } = vi.hoisted(() => ({ mockDownloadBlob: vi.fn() }))
vi.mock('../../../lib/download-blob', () => ({ downloadBlob: mockDownloadBlob }))

const archiveRow = {
  id: 'sgk-row-1',
  internshipId: 'internship-1',
  studentId: 'student-1',
  studentName: 'Ada Student',
  studentNumber: '2024001',
  companyName: 'Example Ltd',
  taxNumber: '1234567890',
  sgkNumber: 'SGK-1',
  startDate: '2026-06-01',
  endDate: '2026-07-01',
  status: 'ACTIVE',
  internshipStatus: 'ONGOING',
  documentPath: null,
}

function renderPage(initialEntry = '/') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <AdministrativeInternshipsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('AdministrativeInternshipsPage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    mockDownloadBlob.mockReset()
  })

  it('shows the archive row and opens its read-only detail modal', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: [archiveRow] } as never)

    renderPage()

    const row = await screen.findByRole('row', { name: /Ada Student/ })
    expect(get).toHaveBeenCalledWith('/sgk', { params: { pageSize: 200 } })
    expect(within(row).getByText('2024001')).toBeVisible()
    expect(within(row).getByText('Example Ltd')).toBeVisible()
    expect(within(row).getByText('Aktif Staj')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Ada Student' })).toHaveAttribute(
      'href',
      '/admin-staff/students/student-1/file',
    )

    fireEvent.click(within(row).getByRole('button', { name: 'Detay' }))

    expect(await screen.findByText('Staj Detayı (Salt Okunur)')).toBeVisible()
    expect(screen.getByText('Aktif Sigortalı')).toBeVisible()
    expect(screen.getByText('Bu kayıt için henüz SGK belgesi yüklenmemiş.')).toBeVisible()

    fireEvent.click(screen.getAllByRole('button', { name: 'Kapat' }).at(-1)!)
    await waitFor(() => expect(screen.queryByText('Staj Detayı (Salt Okunur)')).not.toBeInTheDocument())
  })

  it('preserves the SGK document request and sanitized download filename', async () => {
    const document = new Blob(['sgk document'])
    const get = vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/sgk') {
        return { data: [{ ...archiveRow, documentPath: '/documents/sgk.pdf' }] } as never
      }
      if (url === '/sgk/sgk-row-1/document') return { data: document } as never
      return { data: [] } as never
    })

    renderPage()
    const row = await screen.findByRole('row', { name: /Ada Student/ })
    fireEvent.click(within(row).getByRole('button', { name: 'Detay' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Belgeyi İndir' }))

    await waitFor(() =>
      expect(get).toHaveBeenCalledWith('/sgk/sgk-row-1/document', {
        responseType: 'blob',
      }),
    )
    expect(mockDownloadBlob).toHaveBeenCalledWith(document, 'SGK_Ise_Giris_Ada_Student.pdf')
  })

  it('filters the administrative archive by the existing student and company search fields', async () => {
    const otherRow = {
      ...archiveRow,
      id: 'sgk-row-2',
      internshipId: 'internship-2',
      studentId: 'student-2',
      studentName: 'Bora Student',
      studentNumber: '2024002',
      companyName: 'Another Company',
    }
    vi.spyOn(api, 'get').mockResolvedValue({ data: [archiveRow, otherRow] } as never)

    renderPage()

    expect(await screen.findByRole('row', { name: /Ada Student/ })).toBeVisible()
    expect(screen.getByRole('row', { name: /Bora Student/ })).toBeVisible()

    fireEvent.change(screen.getByPlaceholderText('Öğrenci adı, numarası veya firma ara…'), {
      target: { value: 'example ltd' },
    })

    expect(screen.getByRole('row', { name: /Ada Student/ })).toBeVisible()
    expect(screen.queryByRole('row', { name: /Bora Student/ })).not.toBeInTheDocument()
  })

  it('keeps the ending-within filter inclusive and limited to ongoing internships', async () => {
    const dateAfterDays = (days: number) => {
      const date = new Date()
      date.setHours(12, 0, 0, 0)
      date.setDate(date.getDate() + days)
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      return `${date.getFullYear()}-${month}-${day}T12:00:00`
    }
    const rows = [
      {
        ...archiveRow,
        id: 'ending-window-inclusive',
        internshipId: 'ending-window-inclusive',
        studentName: 'Window Inclusive',
        internshipStatus: 'ONGOING',
        endDate: dateAfterDays(5),
      },
      {
        ...archiveRow,
        id: 'ending-window-outside',
        internshipId: 'ending-window-outside',
        studentName: 'Window Outside',
        internshipStatus: 'ONGOING',
        endDate: dateAfterDays(6),
      },
      {
        ...archiveRow,
        id: 'ending-window-not-ongoing',
        internshipId: 'ending-window-not-ongoing',
        studentName: 'Window Not Ongoing',
        internshipStatus: 'COMPLETED',
        endDate: dateAfterDays(3),
      },
    ]
    vi.spyOn(api, 'get').mockResolvedValue({ data: rows } as never)

    renderPage('/?endingWithin=5')

    expect(await screen.findByRole('row', { name: /Window Inclusive/ })).toBeVisible()
    expect(screen.queryByRole('row', { name: /Window Outside/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('row', { name: /Window Not Ongoing/ })).not.toBeInTheDocument()
  })

  it('keeps the detail modal open and shows no new error when the SGK download fails', async () => {
    const get = vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/sgk') {
        return { data: [{ ...archiveRow, documentPath: '/documents/sgk.pdf' }] } as never
      }
      if (url === '/sgk/sgk-row-1/document') throw new Error('download unavailable')
      return { data: [] } as never
    })

    renderPage()
    const row = await screen.findByRole('row', { name: /Ada Student/ })
    fireEvent.click(within(row).getByRole('button', { name: 'Detay' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Belgeyi İndir' }))

    await waitFor(() =>
      expect(get).toHaveBeenCalledWith('/sgk/sgk-row-1/document', {
        responseType: 'blob',
      }),
    )
    expect(screen.getByText('Staj Detayı (Salt Okunur)')).toBeVisible()
    expect(screen.queryByText('download unavailable')).not.toBeInTheDocument()
    expect(mockDownloadBlob).not.toHaveBeenCalled()
  })
})
