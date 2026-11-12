import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastContext } from '../../../components/ui/toast-context'
import { api } from '../../../lib/api'
import type { EvaluationDetail, EvaluationListItem } from '../api'
import { AcademicEvaluationsPage } from './AcademicEvaluationsPage'

const mockToast = {
  addToast: vi.fn(() => 1),
  dismissToast: vi.fn(),
}

const queueItem: EvaluationListItem = {
  internshipId: 'internship-1',
  studentName: 'Ada Student',
  studentNumber: '2026001',
  companyName: 'Example Company',
  endDate: '2026-06-01',
  employerEvaluationStatus: 'SUBMITTED',
  submittedAt: null,
}

function evaluationDetail(evaluation: EvaluationDetail['evaluation']): EvaluationDetail {
  return {
    internship: {
      id: 'internship-1',
      startDate: '2026-05-01',
      endDate: '2026-06-01',
      totalDays: 20,
      status: 'COMPLETED',
    },
    student: { name: 'Ada Student', number: '2026001', department: 'Software Engineering' },
    company: { name: 'Example Company', supervisorName: 'Supervisor' },
    logs: [],
    evaluation,
    documents: {
      basvuruFormuUrl: '/application.pdf',
      stajDefteriUrl: '/logbook.pdf',
      sicilFisiUrl: null,
    },
  }
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <ToastContext.Provider value={mockToast}>
        <MemoryRouter>
          <AcademicEvaluationsPage />
        </MemoryRouter>
      </ToastContext.Provider>
    </QueryClientProvider>,
  )
}

function mockEvaluationReads(detail: EvaluationDetail) {
  return vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
    if (url === '/academic/evaluations') {
      return { data: { items: [queueItem], total: 1, page: 1, limit: 15 } } as never
    }
    return { data: detail } as never
  })
}

describe('AcademicEvaluationsPage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('keeps revision available and finalization disabled without employer evaluation', async () => {
    mockEvaluationReads(evaluationDetail(null))
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Değerlendir' }))

    expect(await screen.findByText('İşveren henüz dijital değerlendirme bağlantısını onaylamadı.')).toBeVisible()
    expect(await screen.findByRole('button', { name: 'Düzeltme İste' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Kaldı (Başarısız)' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Geçti (Başarılı)' })).toBeDisabled()
  })

  it('trims the commission note and preserves the pass finalization request', async () => {
    mockEvaluationReads(
      evaluationDetail({
        method: 'SUBMITTED',
        employerName: 'Supervisor',
        grades: {},
        submittedAt: null,
      }),
    )
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Değerlendir' }))
    expect(await screen.findByText('Supervisor')).toBeVisible()
    fireEvent.click(await screen.findByRole('button', { name: 'Geçti (Başarılı)' }))
    fireEvent.change(screen.getByLabelText('Komisyon Değerlendirme Notu (İsteğe Bağlı)'), {
      target: { value: '  Başarılı tamamlandı  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Onayla ve Kesinleştir' }))

    await waitFor(() => {
      expect(post).toHaveBeenCalledWith('/academic/evaluations/internship-1/finalize', {
        result: 'PASS',
        note: 'Başarılı tamamlandı',
      })
    })
  })
})
