import { fireEvent, render, screen, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { AdministrativeInternshipsPage } from './AdministrativeInternshipsPage'

const archiveRow = {
  id: 'sgk-row-1',
  internshipId: 'internship-1',
  studentId: 'student-1',
  studentName: 'Ada Student',
  studentNumber: '2024001',
  companyName: 'Example Ltd',
  taxNumber: '1234567890',
  sgkNumber: 'SGK-1',
  startDate: '2026-06-01',
  endDate: '2026-07-01',
  status: 'ACTIVE',
  internshipStatus: 'ONGOING',
  documentPath: null,
}

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <AdministrativeInternshipsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('AdministrativeInternshipsPage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('shows the archive row and opens its read-only detail modal', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: [archiveRow] } as never)

    renderPage()

    const row = await screen.findByRole('row', { name: /Ada Student/ })
    expect(within(row).getByText('2024001')).toBeVisible()
    expect(within(row).getByText('Example Ltd')).toBeVisible()
    expect(within(row).getByText('Aktif Staj')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Ada Student' })).toHaveAttribute(
      'href',
      '/admin-staff/students/student-1/file',
    )

    fireEvent.click(within(row).getByRole('button', { name: 'Detay' }))

    expect(await screen.findByText('Staj Detayı (Salt Okunur)')).toBeVisible()
    expect(screen.getByText('Aktif Sigortalı')).toBeVisible()
    expect(screen.getByText('Bu kayıt için henüz SGK belgesi yüklenmemiş.')).toBeVisible()
  })
})
