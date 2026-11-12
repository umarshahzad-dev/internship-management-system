import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminDepartmentProvider } from '../departments/department-context'
import { DashboardPage } from './DashboardPage'

const mocks = vi.hoisted(() => ({
  fetchInternships: vi.fn(),
  fetchCompanies: vi.fn(),
  fetchDashboardOperations: vi.fn(),
}))

vi.mock('../internships/api/internships', () => ({
  createDailyLog: mocks.fetchInternships,
  fetchCompanies: mocks.fetchCompanies,
  fetchDailyLogs: mocks.fetchInternships,
  fetchEmployerEvaluation: mocks.fetchInternships,
  fetchInternship: mocks.fetchInternships,
  fetchInternshipDocuments: mocks.fetchInternships,
  fetchInternships: mocks.fetchInternships,
  fetchRequiredDocumentTypes: mocks.fetchInternships,
  postInternshipAction: mocks.fetchInternships,
  updateDailyLog: mocks.fetchInternships,
}))

vi.mock('../announcement/components/AnnouncementPanel', () => ({
  AnnouncementPanel: () => null,
}))

vi.mock('./api/dashboard', () => ({
  fetchDashboardOperations: mocks.fetchDashboardOperations,
}))

function renderDashboard(
  role: 'STUDENT' | 'ACADEMIC' | 'ADMINISTRATIVE' | 'ADMIN',
  initialDepartmentId?: string,
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  })

  return render(
    <MemoryRouter>
      <QueryClientProvider client={client}>
        <AdminDepartmentProvider queryClient={client} initialDepartmentId={initialDepartmentId}>
          <DashboardPage role={role} />
        </AdminDepartmentProvider>
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

function expectMetric(label: string, value: number) {
  const labelElement = screen.getByText(label)
  const card = labelElement.closest('section')

  expect(card).not.toBeNull()
  expect(within(card as HTMLElement).getByText(String(value))).toBeInTheDocument()
}

function internship(id: string, status: string) {
  return {
    id,
    status,
    startDate: '2026-06-01',
    endDate: '2026-07-01',
  }
}

describe('DashboardPage metrics', () => {
  beforeEach(() => {
    mocks.fetchInternships.mockReset().mockResolvedValue([])
    mocks.fetchCompanies.mockReset().mockResolvedValue([])
    mocks.fetchDashboardOperations.mockReset().mockResolvedValue([])
  })

  it('counts student active and completed statuses as currently configured', async () => {
    mocks.fetchInternships.mockResolvedValue([
      internship('one', 'ONGOING'),
      internship('two', 'EVALUATION'),
      internship('three', 'COMPLETED'),
      internship('four', 'GRADED'),
      internship('five', 'PENDING_EMPLOYER'),
    ])

    renderDashboard('STUDENT')

    await screen.findByText('5')
    expectMetric('Toplam staj', 5)
    expectMetric('Aktif süreç', 2)
    expectMetric('Tamamlanan', 2)
  })

  it('counts administrative pending and document-review statuses', async () => {
    mocks.fetchInternships.mockResolvedValue([
      internship('one', 'PENDING_EMPLOYER'),
      internship('two', 'PENDING_COMMISSION'),
      internship('three', 'APPROVED_PENDING_SGK'),
      internship('four', 'EVALUATION'),
      internship('five', 'SUBMITTED'),
      internship('six', 'APPROVED'),
      internship('seven', 'ONGOING'),
    ])

    renderDashboard('ADMINISTRATIVE')

    await screen.findByText('7')
    expectMetric('Bölüm başvuruları', 7)
    expectMetric('İşlem bekleyen', 5)
    expectMetric('Belge kontrolü', 3)
    expect(mocks.fetchCompanies).not.toHaveBeenCalled()
  })

  it('counts only COMPLETED as completed for the administrator dashboard', async () => {
    mocks.fetchInternships.mockResolvedValue([
      internship('one', 'PENDING_EMPLOYER'),
      internship('two', 'PENDING_COMMISSION'),
      internship('three', 'SUBMITTED'),
      internship('four', 'COMPLETED'),
      internship('five', 'GRADED'),
    ])

    renderDashboard('ADMIN', 'department-1')

    await screen.findByText('5')
    expectMetric('Toplam başvuru', 5)
    expectMetric('Onay bekleyen', 3)
    expectMetric('Tamamlanan', 1)
  })

  it('uses the department status counts for academic users', async () => {
    mocks.fetchInternships.mockResolvedValue([
      internship('one', 'APPROVED_PENDING_SGK'),
      internship('two', 'EVALUATION'),
      internship('three', 'SUBMITTED'),
      internship('four', 'APPROVED'),
      internship('five', 'ONGOING'),
      internship('six', 'GRADED'),
    ])

    renderDashboard('ACADEMIC')

    await screen.findByText('6')
    expectMetric('Bölüm başvuruları', 6)
    expectMetric('İşlem bekleyen', 3)
    expectMetric('Belge kontrolü', 3)
  })

  it('fills a missing company name from the existing company query', async () => {
    mocks.fetchInternships.mockResolvedValue([
      { ...internship('internship-1', 'ONGOING'), companyId: 'company-1' },
    ])
    mocks.fetchCompanies.mockResolvedValue([{ id: 'company-1', name: 'Acme Systems' }])

    renderDashboard('STUDENT')

    expect(await screen.findByRole('link', { name: /Acme Systems/ })).toBeVisible()
  })
})
