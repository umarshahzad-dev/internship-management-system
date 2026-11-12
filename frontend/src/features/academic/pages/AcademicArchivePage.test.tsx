import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastContext } from '../../../components/ui/toast-context'
import { api } from '../../../lib/api'
import { AcademicArchivePage } from './AcademicArchivePage'

const mockToast = {
  addToast: vi.fn(() => 1),
  dismissToast: vi.fn(),
}

function renderAcademicArchivePage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <ToastContext.Provider value={mockToast}>
        <AcademicArchivePage />
      </ToastContext.Provider>
    </QueryClientProvider>,
  )
}

describe('AcademicArchivePage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('preserves archive filter requests and resets pagination when filters change', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({
      data: { items: [], total: 30, page: 1, limit: 15 },
    } as never)

    renderAcademicArchivePage()

    await waitFor(() => {
      expect(get).toHaveBeenLastCalledWith('/academic/archive', {
        params: { search: undefined, result: undefined, termId: undefined, page: 1, limit: 15 },
      })
    })
    await screen.findByText('Arşiv Kaydı Bulunamadı')

    fireEvent.click(screen.getByRole('button', { name: 'Sonraki' }))
    await waitFor(() => expect(get).toHaveBeenLastCalledWith('/academic/archive', {
      params: { search: undefined, result: undefined, termId: undefined, page: 2, limit: 15 },
    }))

    fireEvent.change(screen.getByPlaceholderText('Öğrenci adı, numarası veya firma adı ile ara...'), {
      target: { value: ' Ada ' },
    })
    await waitFor(() => expect(get).toHaveBeenLastCalledWith('/academic/archive', {
      params: { search: 'Ada', result: undefined, termId: undefined, page: 1, limit: 15 },
    }))

    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'PASS' } })
    await waitFor(() => expect(get).toHaveBeenLastCalledWith('/academic/archive', {
      params: { search: 'Ada', result: 'PASS', termId: undefined, page: 1, limit: 15 },
    }))

    fireEvent.change(screen.getByPlaceholderText('Yıl / Dönem (örn. 2025)'), {
      target: { value: '2025' },
    })
    await waitFor(() => expect(get).toHaveBeenLastCalledWith('/academic/archive', {
      params: { search: 'Ada', result: 'PASS', termId: '2025', page: 1, limit: 15 },
    }))
  })

  it('preserves archive row values and opens the selected internship detail', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        items: [{
          id: 'internship-1',
          studentNumber: '2025001',
          studentName: 'Deniz Kaya',
          companyName: 'Örnek A.Ş.',
          startDate: '2025-06-01',
          endDate: '2025-06-30',
          status: 'COMPLETED',
          result: 'PASS',
          finalizedAt: null,
          academicNote: null,
        }],
        total: 1,
        page: 1,
        limit: 15,
      },
    } as never)

    renderAcademicArchivePage()

    const row = await screen.findByRole('row', { name: /Deniz Kaya/ })
    expect(within(row).getByText('2025001')).toBeVisible()
    expect(within(row).getByText('Örnek A.Ş.')).toBeVisible()
    expect(within(row).getByText('2025-06-01')).toBeVisible()
    expect(within(row).getByText('bitiş: 2025-06-30')).toBeVisible()
    expect(within(row).getByText('Başarılı (Geçti)')).toBeVisible()
    expect(within(row).getByText('—')).toBeVisible()

    fireEvent.click(within(row).getByTitle('Detayları Görüntüle'))
    expect(screen.getByRole('heading', { name: 'Arşivlenmiş Staj Kayıt Detayı' })).toBeVisible()
    expect(within(screen.getByRole('dialog')).getByText('Deniz Kaya')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Staj Defteri PDF' })).toBeVisible()
  })
})
