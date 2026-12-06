import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { AcademicDashboardPage } from './AcademicDashboardPage'

function CurrentPath() {
  return <output>{useLocation().pathname + useLocation().search}</output>
}

describe('AcademicDashboardPage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('shows queue counts and navigates to the selected queue', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        pendingApplications: 2,
        pendingEvaluations: 3,
        revisionRequested: 1,
        activeInternships: 4,
      },
    } as never)
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/academic/dashboard']}>
          <Routes>
            <Route path="/academic/dashboard" element={<AcademicDashboardPage />} />
            <Route path="*" element={<CurrentPath />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    )

    const activeInternshipsCard = await screen.findByRole('button', { name: /Aktif Stajlar/ })
    expect(activeInternshipsCard).toHaveTextContent('4')
    fireEvent.click(activeInternshipsCard)

    expect(await screen.findByText('/academic/students?status=ONGOING')).toBeInTheDocument()
  })
})
