import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { queryClient } from '../../../lib/query-client'
import { AcademicScoringPage } from './AcademicScoringPage'

const mocks = vi.hoisted(() => ({
  internship: {
    data: { id: 'internship-1', status: 'PENDING_EVALUATION' },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  },
  evaluation: {
    data: null as Record<string, unknown> | null,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  },
  fetchGrade: vi.fn(),
  submitScore: vi.fn(),
}))

vi.mock('../../internships/internship.queries', () => ({
  useInternship: () => mocks.internship,
  useEmployerEvaluation: () => mocks.evaluation,
}))

vi.mock('../api/scoring', () => ({
  fetchInternshipGrade: mocks.fetchGrade,
  submitAcademicScore: mocks.submitScore,
}))

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/internships/internship-1/score']}>
        <Routes>
          <Route path="/internships/:internshipId/score" element={<AcademicScoringPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('AcademicScoringPage', () => {
  afterEach(() => {
    mocks.internship = {
      data: { id: 'internship-1', status: 'PENDING_EVALUATION' },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    }
    mocks.evaluation = {
      data: null,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    }
    mocks.fetchGrade.mockReset().mockResolvedValue(null)
    mocks.submitScore.mockReset().mockResolvedValue(undefined)
  })

  it('keeps score entry unavailable outside the EVALUATION status', async () => {
    renderPage()

    expect(
      await screen.findByText(
        'Akademik puan yalnızca işveren değerlendirmesi alınmış EVALUATION aşamasında girilebilir.',
      ),
    ).toBeVisible()
    expect(screen.queryByLabelText('Günlük kayıt puanı')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Puanı kaydet' })).not.toBeInTheDocument()
  })

  it('requires an employer evaluation and submits the entered numeric scores', async () => {
    mocks.internship = {
      data: { id: 'internship-1', status: 'EVALUATION' },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    }
    mocks.evaluation = {
      data: { id: 'evaluation-1' },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    }

    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries')
    renderPage()

    const logScore = await screen.findByLabelText('Günlük kayıt puanı')
    const reportScore = screen.getByLabelText('Rapor puanı')
    fireEvent.change(logScore, { target: { value: '76' } })
    fireEvent.change(reportScore, { target: { value: '81' } })
    fireEvent.click(screen.getByRole('button', { name: 'Puanı kaydet' }))

    await waitFor(() => {
      expect(mocks.submitScore).toHaveBeenCalledWith('internship-1', 76, 81)
    })
    await waitFor(() => {
      expect(invalidateQueries).toHaveBeenCalledWith({
        queryKey: ['internships', 'internship-1'],
      })
      expect(invalidateQueries).toHaveBeenCalledWith({
        queryKey: ['grades', 'internship-1'],
      })
    })
  })
})
