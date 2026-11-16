import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { AcademicStudentsPage } from './AcademicStudentsPage'

describe('AcademicStudentsPage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('opens a student history using the existing endpoint and displays evaluation status', async () => {
    const get = vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url === '/academic/students') {
        return {
          data: {
            items: [{
              id: 'student-1',
              studentNumber: '2024001',
              fullName: 'Ada Student',
              classYear: '3',
              currentInternshipStatus: 'PENDING_EVALUATION',
              lastInternshipAt: null,
            }],
            total: 1,
            page: 1,
            limit: 15,
          },
        } as never
      }

      return {
        data: {
          student: {
            id: 'student-1',
            fullName: 'Ada Student',
            studentNumber: '2024001',
            email: 'ada@example.test',
          },
          internships: [{
            id: 'internship-1',
            companyName: 'Example Ltd',
            startDate: '2026-06-01',
            endDate: '2026-07-01',
            status: 'PENDING_EVALUATION',
            academicFinalizedAt: null,
            createdAt: '2026-05-01',
          }],
        },
      } as never
    })
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <AcademicStudentsPage />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(await screen.findByText('Ada Student')).toBeInTheDocument()
    expect(get).not.toHaveBeenCalledWith('/academic/students/student-1/history')
    fireEvent.click(await screen.findByRole('button', { name: /Staj Geçmişi/ }))

    expect(await screen.findByRole('heading', { name: 'Öğrenci Staj Geçmişi' })).toBeInTheDocument()
    expect(await screen.findByText('Example Ltd')).toBeInTheDocument()
    expect(screen.getAllByText('Değerlendirme Aşamasında')).toHaveLength(2)
    expect(get).toHaveBeenCalledWith('/academic/students/student-1/history')

    fireEvent.click(screen.getAllByRole('button', { name: 'Kapat' }).at(-1)!)
    expect(screen.queryByRole('heading', { name: 'Öğrenci Staj Geçmişi' })).not.toBeInTheDocument()
  })

  it('passes the URL status filter to the API and filters returned rows by that status', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        items: [
          {
            id: 'student-ongoing',
            studentNumber: '2024001',
            fullName: 'Ada Ongoing',
            classYear: '3',
            currentInternshipStatus: 'ONGOING',
            lastInternshipAt: null,
          },
          {
            id: 'student-pending',
            studentNumber: '2024002',
            fullName: 'Bora Pending',
            classYear: '2',
            currentInternshipStatus: 'PENDING_EVALUATION',
            lastInternshipAt: null,
          },
        ],
        total: 2,
        page: 1,
        limit: 15,
      },
    } as never)
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/academic/students?status=ONGOING']}>
          <AcademicStudentsPage />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(await screen.findByText('Ada Ongoing')).toBeInTheDocument()
    expect(screen.queryByText('Bora Pending')).not.toBeInTheDocument()
    expect(get).toHaveBeenCalledWith('/academic/students', {
      params: { search: undefined, status: 'ONGOING', page: 1, limit: 15 },
    })
  })
})
