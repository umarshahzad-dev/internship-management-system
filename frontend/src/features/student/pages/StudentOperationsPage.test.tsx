import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { StudentOperationsPage } from './StudentOperationsPage'

const mocks = vi.hoisted(() => ({
  companies: { data: [] as Array<{ id: string; name: string }>, isError: false, isLoading: false },
  internships: {
    data: [] as Array<{
      id: string
      status: string
      startDate: string
      companyName?: string
      companyId?: string
    }>,
    isError: false,
    isLoading: false,
    refetch: vi.fn(),
  },
  documents: {
    data: [] as Array<Record<string, unknown>>,
    isError: false,
    isLoading: false,
    refetch: vi.fn(),
  },
  documentTypes: {
    data: [] as Array<{ id: string; name: string; isRequired?: boolean; source?: string }>,
    isError: false,
    isLoading: false,
    refetch: vi.fn(),
  },
}))

vi.mock('../../internships/internship.queries', () => ({
  useCompanies: () => mocks.companies,
  useInternships: () => mocks.internships,
  useInternshipDocuments: () => mocks.documents,
  useRequiredDocumentTypes: () => mocks.documentTypes,
}))

function renderPage() {
  return render(
    <MemoryRouter>
      <StudentOperationsPage />
    </MemoryRouter>,
  )
}

describe('StudentOperationsPage', () => {
  beforeEach(() => {
    mocks.companies = { data: [{ id: 'company-1', name: 'Kurum A' }], isError: false, isLoading: false }
    mocks.internships = {
      data: [
        {
          id: 'internship-pending',
          status: 'PENDING_EVALUATION',
          startDate: '2026-06-01',
          companyName: 'Kurum A',
        },
        {
          id: 'internship-evaluation',
          status: 'EVALUATION',
          startDate: '2026-07-01',
          companyName: 'Kurum B',
        },
      ],
      isError: false,
      isLoading: false,
      refetch: vi.fn(),
    }
    mocks.documents = {
      data: [],
      isError: false,
      isLoading: false,
      refetch: vi.fn(),
    }
    mocks.documentTypes = {
      data: [{ id: 'type-1', name: 'Staj başvuru belgesi', isRequired: true }],
      isError: false,
      isLoading: false,
      refetch: vi.fn(),
    }
  })

  it('defaults to the first internship and shows its pending required-document checklist', () => {
    renderPage()

    expect(screen.getByText('PENDING · v0')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /belge ekranından yükleyin/i })).toHaveAttribute(
      'href',
      '/internships/internship-pending/documents',
    )
    expect(
      screen.getAllByRole('link', { name: 'Oluştur' }).map((link) => link.getAttribute('href')),
    ).toContain('/internships/internship-pending/application-form')
    expect(
      screen.getByText('Staj defteri, değerlendirme aşamasından sonra erişime açılır.'),
    ).toBeInTheDocument()
  })

  it('shows the logbook PDF link only for the existing completion statuses', () => {
    renderPage()
    fireEvent.change(screen.getByLabelText('Kontrol edilecek staj'), {
      target: { value: 'internship-evaluation' },
    })

    expect(screen.getByRole('link', { name: 'PDF indir' })).toHaveAttribute(
      'href',
      '/internships/internship-evaluation/staj-defteri',
    )
    expect(screen.queryByText('Staj defteri, değerlendirme aşamasından sonra erişime açılır.'))
      .not.toBeInTheDocument()
  })

  it('shows the existing empty state when no internship exists', () => {
    mocks.internships = {
      data: [],
      isError: false,
      isLoading: false,
      refetch: vi.fn(),
    }

    renderPage()

    expect(screen.getByText('Henüz staj başvurunuz yok')).toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Kontrol edilecek staj' })).not.toBeInTheDocument()
  })
})
