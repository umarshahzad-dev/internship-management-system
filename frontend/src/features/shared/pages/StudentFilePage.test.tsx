import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { StudentFilePage } from './StudentFilePage'

describe('StudentFilePage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('keeps the administrative staff endpoint, return path, and empty state', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        student: {
          id: 'student-2',
          firstName: 'Deniz',
          lastName: 'Kaya',
          studentNumber: null,
          tcKimlik: null,
          email: 'deniz@example.test',
          phone: null,
          address: null,
          departmentName: null,
        },
        internships: [],
      },
    } as never)
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/admin-staff/students/student-2/file']}>
          <Routes>
            <Route
              path="/admin-staff/students/:id/file"
              element={<StudentFilePage audience="admin-staff" />}
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(await screen.findByText('Deniz Kaya')).toBeVisible()
    expect(screen.getByRole('link', { name: /Geri dön/ })).toHaveAttribute(
      'href',
      '/admin-staff/sgk-queue',
    )
    expect(screen.getByText('Staj kaydı bulunamadı')).toBeVisible()
    expect(get).toHaveBeenCalledWith('/admin-staff/students/student-2/file')
  })

  it('renders the existing student summary, internship history, and document link', async () => {
    const get = vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        student: {
          id: 'student-1',
          firstName: 'Ada',
          lastName: 'Yılmaz',
          studentNumber: '2024001',
          tcKimlik: '12345678901',
          email: 'ada@example.test',
          phone: '5550000000',
          address: 'Konya',
          departmentName: 'Bilgisayar Mühendisliği',
        },
        internships: [
          {
            id: 'internship-1',
            status: 'PENDING_EVALUATION',
            startDate: '2026-06-01',
            endDate: '2026-06-30',
            companyName: 'Example Ltd',
            documents: [
              {
                id: 'document-1',
                name: 'Staj belgesi.pdf',
                type: 'PDF',
                source: 'UPLOAD',
                downloadUrl: '/files/internship-1/document-1',
              },
            ],
            statusHistory: [
              {
                fromStatus: 'ONGOING',
                toStatus: 'PENDING_EVALUATION',
                reason: 'Defter teslim edildi',
                changedAt: '2026-07-01T10:00:00.000Z',
                changedBy: 'academic-1',
              },
            ],
            sgkStatus: 'ACTIVE',
            employerEvaluation: {
              method: 'DIGITAL',
              employerName: 'Employer Name',
              grades: {},
              submittedAt: '2026-07-01T09:00:00.000Z',
            },
            finalGrade: {
              result: 'BA',
              notes: null,
              finalizedAt: '2026-07-02T09:00:00.000Z',
              finalScore: 85,
            },
          },
        ],
      },
    } as never)
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/academic/students/student-1/file']}>
          <Routes>
            <Route
              path="/academic/students/:id/file"
              element={<StudentFilePage audience="academic" />}
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(await screen.findByRole('heading', { name: 'Öğrenci Dosyası' })).toBeVisible()
    expect(screen.getByText('Ada Yılmaz')).toBeVisible()
    expect(screen.getByText('12345678901')).toBeVisible()
    expect(screen.getByText('Example Ltd')).toBeVisible()
    expect(screen.getAllByText('Değerlendirme')).toHaveLength(2)
    expect(screen.getByText('Defter teslim edildi')).toBeVisible()
    expect(screen.getByRole('link', { name: /İndir/ })).toHaveAttribute(
      'href',
      '/files/internship-1/document-1',
    )
    expect(get).toHaveBeenCalledWith('/academic/students/student-1/file')
  })
})
