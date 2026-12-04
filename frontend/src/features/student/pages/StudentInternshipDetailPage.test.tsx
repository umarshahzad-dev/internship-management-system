import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastContext } from '../../../components/ui/toast-context'
import { api } from '../../../lib/api'
import { StudentInternshipDetailPage } from './StudentInternshipDetailPage'

const toast = { addToast: vi.fn(), dismissToast: vi.fn() }
const originalCreateObjectUrl = Object.getOwnPropertyDescriptor(window.URL, 'createObjectURL')
const originalRevokeObjectUrl = Object.getOwnPropertyDescriptor(window.URL, 'revokeObjectURL')

afterEach(() => {
  vi.restoreAllMocks()
  toast.addToast.mockClear()
  if (originalCreateObjectUrl) {
    Object.defineProperty(window.URL, 'createObjectURL', originalCreateObjectUrl)
  } else {
    Reflect.deleteProperty(window.URL, 'createObjectURL')
  }
  if (originalRevokeObjectUrl) {
    Object.defineProperty(window.URL, 'revokeObjectURL', originalRevokeObjectUrl)
  } else {
    Reflect.deleteProperty(window.URL, 'revokeObjectURL')
  }
})

const baseInternship = {
  id: 'internship-state-check',
  startDate: '2026-06-01',
  endDate: '2026-06-30',
  totalWorkingDays: 22,
  isRemote: false,
  scope: ['SOFTWARE'],
  scopeOtherNote: null,
  company: {
    id: 'company-state-check',
    name: 'State Check Company',
    city: 'Konya',
    address: 'Test address',
    industry: 'Software',
    contactEmail: 'contact@example.test',
    isVerified: true,
  },
  supervisor: { fullName: 'Ada Yılmaz', branch: 'Software', title: 'Engineer', email: 'ada@example.test' },
  documents: [],
  dailyLogs: [],
  statusHistory: [],
  employerEvaluationStatus: 'PENDING',
  employerTokenExpiresAt: null,
  academicNote: 'Existing academic note',
}

function renderDetailPage(status: string) {
  const get = vi.spyOn(api, 'get').mockImplementation(async (url) => {
    if (url === '/student/internships/internship-state-check') {
      return { data: { ...baseInternship, status } } as never
    }
    return { data: [] } as never
  })

  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const result = render(
    <QueryClientProvider client={queryClient}>
      <ToastContext.Provider value={toast}>
        <MemoryRouter initialEntries={['/student/internships/internship-state-check']}>
          <Routes>
            <Route path="/student/internships/:id" element={<StudentInternshipDetailPage />} />
            <Route path="/student/dashboard" element={<p>Student dashboard destination</p>} />
          </Routes>
        </MemoryRouter>
      </ToastContext.Provider>
    </QueryClientProvider>,
  )
  return { ...result, get }
}

describe('StudentInternshipDetailPage existing status gates', () => {
  it('shows the revision note and edit action only for REVISION_REQUESTED', async () => {
    renderDetailPage('REVISION_REQUESTED')

    expect(await screen.findByRole('button', { name: 'Başvuruyu Düzenle' })).toHaveAttribute(
      'type',
      'button',
    )
    expect(screen.getByText('Existing academic note')).toBeVisible()
    expect(screen.queryByRole('button', { name: /Başvuruyu Geri Çek/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'İşveren Değerlendirme Süreci' })).not.toBeInTheDocument()
  })

  it('shows the logbook, lock notice, and resend action for PENDING_EVALUATION', async () => {
    renderDetailPage('PENDING_EVALUATION')

    expect(await screen.findByRole('heading', { name: 'Staj Günlüğü & Defteri' })).toBeVisible()
    expect(screen.getByText('Defter Kilitli — İşveren Değerlendirmesi Bekleniyor')).toBeVisible()
    expect(screen.getByRole('heading', { name: 'İşveren Değerlendirme Süreci' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Değerlendirme Linkini Yeniden Gönder' })).toBeEnabled()
  })

  it('keeps the legacy EVALUATION status on the same existing pending-evaluation screen', async () => {
    renderDetailPage('EVALUATION')

    expect(await screen.findByRole('heading', { name: 'Staj Günlüğü & Defteri' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'İşveren Değerlendirme Süreci' })).toBeVisible()
  })

  it('shows the logbook without the employer evaluation card for ONGOING', async () => {
    renderDetailPage('ONGOING')

    expect(await screen.findByRole('heading', { name: 'Staj Günlüğü & Defteri' })).toBeVisible()
    expect(screen.queryByText('Defter Kilitli — İşveren Değerlendirmesi Bekleniyor')).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'İşveren Değerlendirme Süreci' })).not.toBeInTheDocument()
  })

  it('shows the rejected message and new application action for REJECTED', async () => {
    renderDetailPage('REJECTED')

    expect(await screen.findByText('Komisyon Kararı: BAŞARISIZ (REJECTED)')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Yeni Staj Başlat' })).toBeEnabled()
    expect(screen.queryByRole('heading', { name: 'Staj Günlüğü & Defteri' })).not.toBeInTheDocument()
  })
})

describe('StudentInternshipDetailPage actions', () => {
  it('withdraws from the existing confirmation flow, notifies, and navigates to the dashboard', async () => {
    renderDetailPage('PENDING_COMMISSION')
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)

    fireEvent.click(await screen.findByRole('button', { name: 'Başvuruyu Geri Çek' }))
    fireEvent.click(screen.getByRole('button', { name: 'Evet, Geri Çek' }))

    await waitFor(() =>
      expect(post).toHaveBeenCalledWith('/student/internships/internship-state-check/withdraw'),
    )
    expect(toast.addToast).toHaveBeenCalledWith({
      variant: 'success',
      title: 'Staj başvurunuz başarıyla geri çekildi.',
    })
    expect(await screen.findByText('Student dashboard destination')).toBeVisible()
  })

  it('resends the employer link and refetches internship detail on success', async () => {
    const { get } = renderDetailPage('PENDING_EVALUATION')
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)
    const initialReadCount = get.mock.calls.length

    fireEvent.click(await screen.findByRole('button', { name: 'Değerlendirme Linkini Yeniden Gönder' }))

    await waitFor(() =>
      expect(post).toHaveBeenCalledWith(
        '/student/internships/internship-state-check/resend-employer-link',
      ),
    )
    expect(toast.addToast).toHaveBeenCalledWith({
      variant: 'success',
      title: 'İşveren değerlendirme bağlantısı başarıyla tekrar gönderildi.',
    })
    await waitFor(() => expect(get.mock.calls.length).toBeGreaterThan(initialReadCount))
  })

  it('downloads PDF content as an attachment and revokes the object URL', async () => {
    const { get } = renderDetailPage('PENDING_COMMISSION')
    await screen.findByText('State Check Company')
    const pdf = new Blob(['pdf-bytes'], { type: 'application/pdf' })
    get.mockResolvedValue({ data: pdf } as never)
    const createObjectUrl = vi.fn().mockReturnValue('blob:student-document')
    const revokeObjectUrl = vi.fn()
    Object.defineProperty(window.URL, 'createObjectURL', { configurable: true, value: createObjectUrl })
    Object.defineProperty(window.URL, 'revokeObjectURL', { configurable: true, value: revokeObjectUrl })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)

    fireEvent.click(screen.getByRole('button', { name: 'Başvuru Formu' }))

    await waitFor(() => expect(createObjectUrl).toHaveBeenCalledOnce())
    expect(get).toHaveBeenLastCalledWith(
      '/student/internships/internship-state-check/documents/basvuru-formu',
      { responseType: 'blob' },
    )
    expect(createObjectUrl.mock.calls[0][0]).toMatchObject({ type: 'application/pdf' })
    expect(click).toHaveBeenCalledOnce()
    expect(revokeObjectUrl).toHaveBeenCalledWith('blob:student-document')
  })

  it('shows an error toast without opening a new tab when PDF retrieval fails', async () => {
    const { get } = renderDetailPage('PENDING_COMMISSION')
    await screen.findByText('State Check Company')
    get.mockRejectedValue(new Error('download failed'))
    const open = vi.spyOn(window, 'open').mockImplementation(() => null)

    fireEvent.click(screen.getByRole('button', { name: 'Başvuru Formu' }))

    await waitFor(() =>
      expect(toast.addToast).toHaveBeenCalledWith({
        variant: 'error',
        title: 'Belge indirilemedi',
        message: 'download failed',
      }),
    )
    expect(open).not.toHaveBeenCalled()
  })
})
