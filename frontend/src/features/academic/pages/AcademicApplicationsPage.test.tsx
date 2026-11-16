import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { ToastContext } from '../../../components/ui/toast-context'
import { AcademicApplicationsPage } from './AcademicApplicationsPage'

const toast = {
  addToast: vi.fn(),
  dismissToast: vi.fn(),
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })

  const rendered = render(
    <QueryClientProvider client={queryClient}>
      <ToastContext.Provider value={toast}>
        <MemoryRouter initialEntries={['/academic/applications']}>
          <AcademicApplicationsPage />
        </MemoryRouter>
      </ToastContext.Provider>
    </QueryClientProvider>,
  )

  return { ...rendered, queryClient }
}

function mockApplicationReads() {
  return vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
    if (url === '/academic/applications') {
      return {
        data: {
          items: [{
            id: 'application-1',
            studentNumber: '2026007',
            studentName: 'Zeynep Kaya',
            companyName: 'Örnek Teknoloji',
            startDate: '2026-07-01',
            endDate: '2026-07-30',
            submittedAt: '2026-06-15T10:00:00Z',
            status: 'PENDING_COMMISSION',
          }],
          total: 1,
          page: 1,
          limit: 15,
        },
      } as never
    }

    if (url === '/academic/applications/application-1') {
      return {
        data: {
          id: 'application-1',
          status: 'PENDING_COMMISSION',
          startDate: '2026-07-01',
          endDate: '2026-07-30',
          createdAt: '2026-06-15T10:00:00Z',
          updatedAt: '2026-06-15T10:00:00Z',
          student: {
            id: 'student-1',
            name: 'Zeynep Kaya',
            studentNumber: '2026007',
            email: 'zeynep@example.test',
          },
          company: {
            id: 'company-1',
            name: 'Örnek Teknoloji',
            taxNumber: '1234567890',
            sgkNumber: null,
            city: 'Konya',
            contactEmail: null,
          },
          documents: [],
          statusHistory: [],
        },
      } as never
    }

    return { data: {} } as never
  })
}

describe('AcademicApplicationsPage actions', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    toast.addToast.mockReset()
    toast.dismissToast.mockReset()
  })

  it('approves the selected application and keeps the existing feedback and cache invalidations', async () => {
    const get = mockApplicationReads()
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)
    const { queryClient } = renderPage()
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries')

    expect(await screen.findByText('Zeynep Kaya')).toBeInTheDocument()
    expect(get).not.toHaveBeenCalledWith('/academic/applications/application-1')
    fireEvent.click(await screen.findByRole('button', { name: /İncele/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'Onayla' }))

    await waitFor(() => {
      expect(post).toHaveBeenCalledWith('/academic/applications/application-1/approve')
    })
    expect(toast.addToast).toHaveBeenCalledWith({
      title: 'Başvuru onaylandı',
      message: 'Staj SGK işlem kuyruğuna aktarıldı.',
      variant: 'success',
    })
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['academic'] })
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['dashboard'] })
    expect(screen.queryByRole('button', { name: 'Düzeltme İste' })).toBeNull()
  })

  it.each([
    {
      action: 'Reddet',
      dialogTitle: 'Başvuruyu Reddet',
      submitLabel: 'Reddi Onayla',
      endpoint: '/academic/applications/application-1/reject',
      successTitle: 'Başvuru reddedildi',
    },
    {
      action: 'Düzeltme İste',
      dialogTitle: 'Düzeltme Talep Et',
      submitLabel: 'Düzeltme Gönder',
      endpoint: '/academic/applications/application-1/request-revision',
      successTitle: 'Düzeltme talep edildi',
    },
  ])(
    'keeps the $action reason minimum, trimming, endpoint, and feedback',
    async ({ action, dialogTitle, submitLabel, endpoint, successTitle }) => {
      mockApplicationReads()
      const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)
      renderPage()

      fireEvent.click(await screen.findByRole('button', { name: /İncele/ }))
      fireEvent.click(await screen.findByRole('button', { name: action }))
      const dialogHeading = await screen.findByRole('heading', { name: dialogTitle })
      const dialog = dialogHeading.closest('[role="dialog"]')
      expect(dialog).not.toBeNull()
      const reasonDialog = dialog as HTMLElement
      expect(within(reasonDialog).getByRole('heading', { name: dialogTitle })).toBeVisible()

      fireEvent.click(within(reasonDialog).getByRole('button', { name: submitLabel }))
      expect(
        within(reasonDialog).getByText('Lütfen en az 10 karakterlik açıklayıcı bir gerekçe giriniz.'),
      ).toBeVisible()
      expect(post).not.toHaveBeenCalled()

      fireEvent.change(within(reasonDialog).getByLabelText('Gerekçe Açıklaması *'), {
        target: { value: '  Eksik belge bilgisi  ' },
      })
      fireEvent.click(within(reasonDialog).getByRole('button', { name: submitLabel }))

      await waitFor(() => {
        expect(post).toHaveBeenCalledWith(endpoint, { reason: 'Eksik belge bilgisi' })
      })
      expect(toast.addToast).toHaveBeenCalledWith(
        expect.objectContaining({ title: successTitle, variant: 'success' }),
      )
      expect(screen.queryByRole('dialog')).toBeNull()
    },
  )
})
