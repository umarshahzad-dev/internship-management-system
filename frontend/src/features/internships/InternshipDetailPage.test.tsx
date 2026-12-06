import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { InternshipDetail } from './internship.types'

const mocks = vi.hoisted(() => ({
  useCompanies: vi.fn(),
  useCreateDailyLog: vi.fn(),
  useDailyLogs: vi.fn(),
  useEmployerEvaluation: vi.fn(),
  useFinalGrade: vi.fn(),
  useInternship: vi.fn(),
  useUpdateDailyLog: vi.fn(),
  calculateWorkingDays: vi.fn(),
  createLog: vi.fn(),
  updateLog: vi.fn(),
}))

vi.mock('./internship.queries', () => ({
  useCompanies: mocks.useCompanies,
  useCreateDailyLog: mocks.useCreateDailyLog,
  useDailyLogs: mocks.useDailyLogs,
  useEmployerEvaluation: mocks.useEmployerEvaluation,
  useFinalGrade: mocks.useFinalGrade,
  useInternship: mocks.useInternship,
  useUpdateDailyLog: mocks.useUpdateDailyLog,
}))

vi.mock('./api/internships', () => ({
  calculateWorkingDays: mocks.calculateWorkingDays,
}))

vi.mock('../evaluations/components/EmployerEvaluationPanel', () => ({
  EmployerEvaluationPanel: ({ internshipId }: { internshipId: string }) => (
    <div data-testid="employer-evaluation-panel">{internshipId}</div>
  ),
}))

import { InternshipDetailPage } from './InternshipDetailPage'

const internship: InternshipDetail = {
  id: 'internship-1',
  status: 'ONGOING',
  startDate: '2026-06-01',
  endDate: '2026-06-30',
  companyId: 'company-1',
  companyName: 'Example Company',
}

function renderPage(role: 'STUDENT' | 'ACADEMIC' | 'ADMIN' | 'ADMINISTRATIVE') {
  return render(
    <MemoryRouter initialEntries={['/internships/internship-1']}>
      <Routes>
        <Route
          path="/internships/:id"
          element={<InternshipDetailPage role={role} />}
        />
      </Routes>
    </MemoryRouter>,
  )
}

describe('InternshipDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.useInternship.mockReturnValue({
      isLoading: false,
      isError: false,
      data: internship,
      refetch: vi.fn(),
    })
    mocks.useCompanies.mockReturnValue({ data: [] })
    mocks.useDailyLogs.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })
    mocks.useEmployerEvaluation.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })
    mocks.useFinalGrade.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })
    mocks.useCreateDailyLog.mockReturnValue({
      isPending: false,
      mutateAsync: mocks.createLog,
    })
    mocks.useUpdateDailyLog.mockReturnValue({
      isPending: false,
      mutateAsync: mocks.updateLog,
    })
    mocks.createLog.mockResolvedValue(undefined)
    mocks.updateLog.mockResolvedValue(undefined)
    mocks.calculateWorkingDays.mockResolvedValue({ totalDays: 12 })
  })

  it('shows the existing loading and missing-internship states', () => {
    mocks.useInternship.mockReturnValueOnce({ isLoading: true })
    const loading = renderPage('STUDENT')
    expect(screen.getByRole('status', { name: 'Staj detayı yükleniyor' })).toBeVisible()
    loading.unmount()

    const refetch = vi.fn()
    mocks.useInternship.mockReturnValueOnce({
      isLoading: false,
      isError: true,
      data: undefined,
      refetch,
    })
    renderPage('STUDENT')

    expect(screen.getByRole('alert', { name: 'Staj bulunamadı' })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Tekrar dene' }))
    expect(refetch).toHaveBeenCalledOnce()
  })

  it('keeps role- and state-dependent document links and academic evaluation access', () => {
    mocks.useInternship.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { ...internship, status: 'EVALUATION' },
      refetch: vi.fn(),
    })

    const student = renderPage('STUDENT')
    expect(screen.getByRole('link', { name: 'Belgeler' })).toHaveAttribute(
      'href',
      '/internships/internship-1/documents',
    )
    expect(screen.getByRole('link', { name: 'Başvuru formu' })).toHaveAttribute(
      'href',
      '/internships/internship-1/application-form',
    )
    expect(screen.getByRole('link', { name: 'Staj defteri' })).toBeVisible()
    expect(screen.queryByRole('link', { name: 'Sicil fişi' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Akademik puan' })).not.toBeInTheDocument()
    expect(mocks.useDailyLogs).toHaveBeenLastCalledWith('internship-1', true)
    expect(mocks.useEmployerEvaluation).toHaveBeenLastCalledWith(
      'internship-1',
      false,
    )
    student.unmount()

    renderPage('ACADEMIC')
    expect(screen.queryByText('Çalışma günü hesapla')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sicil fişi' })).toBeVisible()
    expect(screen.getByRole('link', { name: 'Akademik puan' })).toHaveAttribute(
      'href',
      '/scoring/internship-1',
    )
    expect(screen.getByTestId('employer-evaluation-panel')).toHaveTextContent(
      'internship-1',
    )
  })

  it('keeps graded results read-only and requests evaluation data for students', () => {
    mocks.useInternship.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { ...internship, status: 'GRADED' },
      refetch: vi.fn(),
    })
    mocks.useEmployerEvaluation.mockReturnValue({
      data: {
        grades: { Quality: 90 },
        comments: 'Good work',
        employerName: 'Example Employer',
        submittedAt: '2026-07-01T10:00:00.000Z',
        employerLogsApprovedAt: null,
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })
    mocks.useFinalGrade.mockReturnValue({
      data: {
        employerScore: 90,
        academicScore: 85,
        finalScore: 88,
        letterGrade: 'AA',
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })

    renderPage('STUDENT')

    expect(mocks.useEmployerEvaluation).toHaveBeenCalledWith('internship-1', true)
    expect(mocks.useFinalGrade).toHaveBeenCalledWith('internship-1', true)
    expect(screen.getByRole('link', { name: 'Staj defteri' })).toHaveAttribute(
      'href',
      '/internships/internship-1/staj-defteri',
    )
    expect(screen.queryByRole('link', { name: 'Akademik puan' })).not.toBeInTheDocument()
    expect(screen.getByText('Quality')).toBeVisible()
    expect(screen.getByText('Good work')).toBeVisible()
    expect(screen.getByText(/Example Employer/)).toBeVisible()
    expect(screen.getByText('AA')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Düzenle' })).not.toBeInTheDocument()
  })

  it('keeps academic documents visible after completion while hiding the scoring action', () => {
    mocks.useInternship.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { ...internship, status: 'COMPLETED' },
      refetch: vi.fn(),
    })

    renderPage('ACADEMIC')

    expect(screen.getByRole('link', { name: 'Staj defteri' })).toHaveAttribute(
      'href',
      '/internships/internship-1/staj-defteri',
    )
    expect(screen.getByRole('link', { name: 'Sicil fişi' })).toHaveAttribute(
      'href',
      '/internships/internship-1/sicil-fisi',
    )
    expect(screen.queryByRole('link', { name: 'Akademik puan' })).not.toBeInTheDocument()
  })

  it('keeps result retry actions and employer log approval details', () => {
    const retryEvaluation = vi.fn()
    const retryFinalGrade = vi.fn()
    mocks.useInternship.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { ...internship, status: 'COMPLETED' },
      refetch: vi.fn(),
    })
    mocks.useEmployerEvaluation.mockReturnValue({
      data: {
        grades: {},
        comments: null,
        employerName: 'Example Employer',
        submittedAt: '2026-07-01T10:00:00.000Z',
        employerLogsApprovedAt: '2026-07-02T11:30:00.000Z',
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })
    mocks.useFinalGrade.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      refetch: retryFinalGrade,
    })

    const { unmount } = renderPage('STUDENT')

    expect(screen.getByText(/Günlük kayıtlar işveren tarafından dijital olarak onaylandı/)).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Tekrar dene' }))
    expect(retryFinalGrade).toHaveBeenCalledOnce()
    unmount()

    mocks.useEmployerEvaluation.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      refetch: retryEvaluation,
    })
    mocks.useFinalGrade.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      refetch: vi.fn(),
    })

    renderPage('STUDENT')

    expect(screen.getByRole('alert', { name: 'Değerlendirme alınamadı' })).toBeVisible()
    expect(screen.getByRole('status', { name: 'Final notu yükleniyor' })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Tekrar dene' }))
    expect(retryEvaluation).toHaveBeenCalledOnce()
  })

  it('keeps daily-log editing and working-day calculation interactions', async () => {
    mocks.useDailyLogs.mockReturnValue({
      data: [
        {
          id: 'log-1',
          internshipId: 'internship-1',
          logDate: '2026-06-02',
          content: 'Implemented a feature',
        },
      ],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })
    const user = userEvent.setup()
    renderPage('STUDENT')

    await user.click(screen.getByRole('button', { name: 'Düzenle' }))
    expect(screen.getByLabelText('Tarih')).toHaveValue('2026-06-02')
    expect(screen.getByLabelText('Gün içeriği')).toHaveValue('Implemented a feature')
    await user.click(screen.getByRole('button', { name: 'Kaydı güncelle' }))
    await waitFor(() =>
      expect(mocks.updateLog).toHaveBeenCalledWith({
        id: 'log-1',
        logDate: '2026-06-02',
        content: 'Implemented a feature',
      }),
    )

    fireEvent.change(screen.getByLabelText('Başlangıç'), {
      target: { value: '2026-06-01' },
    })
    fireEvent.change(screen.getByLabelText('Bitiş'), {
      target: { value: '2026-06-30' },
    })
    await user.click(screen.getByRole('button', { name: 'Hesapla' }))

    await waitFor(() =>
      expect(mocks.calculateWorkingDays).toHaveBeenCalledWith({
        startDate: '2026-06-01',
        endDate: '2026-06-30',
      }),
    )
    expect(screen.getByRole('status')).toHaveTextContent(
      'Toplam çalışma günü: 12',
    )
  })

  it('creates a daily log with the current date and content fields', async () => {
    const user = userEvent.setup()
    mocks.useDailyLogs.mockReturnValue({
      data: [
        {
          id: 'log-existing',
          internshipId: 'internship-1',
          logDate: '2026-06-02',
          content: 'Existing daily log',
        },
      ],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })
    renderPage('STUDENT')

    fireEvent.change(screen.getByLabelText('Tarih'), {
      target: { value: '2026-06-03' },
    })
    fireEvent.change(screen.getByLabelText('Gün içeriği'), {
      target: { value: 'Reviewed the requirements' },
    })
    await user.click(screen.getByRole('button', { name: 'Kayıt ekle' }))

    await waitFor(() =>
      expect(mocks.createLog).toHaveBeenCalledWith({
        logDate: '2026-06-03',
        content: 'Reviewed the requirements',
      }),
    )
  })

  it('clears the daily-log editor after a successful update and create', async () => {
    const user = userEvent.setup()
    mocks.useDailyLogs.mockReturnValue({
      data: [
        {
          id: 'log-1',
          internshipId: 'internship-1',
          logDate: '2026-06-02',
          content: 'Existing daily log',
        },
      ],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })
    renderPage('STUDENT')

    await user.click(screen.getByRole('button', { name: 'Düzenle' }))
    await user.click(screen.getByRole('button', { name: 'Kaydı güncelle' }))
    await waitFor(() => expect(mocks.updateLog).toHaveBeenCalledOnce())

    expect(screen.getByLabelText('Tarih')).toHaveValue('')
    expect(screen.getByLabelText('Gün içeriği')).toHaveValue('')
    expect(screen.getByText('Yeni günlük kayıt')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Vazgeç' })).not.toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Tarih'), {
      target: { value: '2026-06-03' },
    })
    fireEvent.change(screen.getByLabelText('Gün içeriği'), {
      target: { value: 'New daily log' },
    })
    await user.click(screen.getByRole('button', { name: 'Kayıt ekle' }))
    await waitFor(() => expect(mocks.createLog).toHaveBeenCalledOnce())

    expect(screen.getByLabelText('Tarih')).toHaveValue('')
    expect(screen.getByLabelText('Gün içeriği')).toHaveValue('')
  })

  it('shows the current empty-log state without the entry form', () => {
    renderPage('STUDENT')

    expect(screen.getByText('Henüz günlük kayıt eklenmedi.')).toBeVisible()
    expect(screen.queryByLabelText('Tarih')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Kayıt ekle' })).not.toBeInTheDocument()
  })

  it('keeps academic log visibility restricted before evaluation and retries log-read errors', () => {
    mocks.useInternship.mockReturnValue({
      isLoading: false,
      isError: false,
      data: internship,
      refetch: vi.fn(),
    })
    renderPage('ACADEMIC')

    expect(mocks.useDailyLogs).toHaveBeenLastCalledWith('internship-1', false)
    expect(
      screen.getByText(
        'Günlük kayıtları değerlendirme aşaması başladığında görüntülenebilir.',
      ),
    ).toBeVisible()

    const refetch = vi.fn()
    mocks.useDailyLogs.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      refetch,
    })
    const { unmount } = renderPage('STUDENT')
    expect(screen.getByRole('alert', { name: 'Günlük kayıtlar alınamadı' })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Tekrar dene' }))
    expect(refetch).toHaveBeenCalledOnce()
    unmount()
  })
})
