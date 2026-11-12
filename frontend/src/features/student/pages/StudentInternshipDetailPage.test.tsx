import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ToastContext } from '../../../components/ui/toast-context'
import { api } from '../../../lib/api'
import { StudentInternshipDetailPage } from './StudentInternshipDetailPage'

const toast = { addToast: vi.fn(), dismissToast: vi.fn() }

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
  vi.spyOn(api, 'get').mockImplementation(async (url) => {
    if (url === '/student/internships/internship-state-check') {
      return { data: { ...baseInternship, status } } as never
    }
    return { data: [] } as never
  })

  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastContext.Provider value={toast}>
        <MemoryRouter initialEntries={['/student/internships/internship-state-check']}>
          <Routes>
            <Route path="/student/internships/:id" element={<StudentInternshipDetailPage />} />
          </Routes>
        </MemoryRouter>
      </ToastContext.Provider>
    </QueryClientProvider>,
  )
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
