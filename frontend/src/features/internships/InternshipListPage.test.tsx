import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InternshipListPage } from './InternshipListPage'
import { AdminDepartmentProvider } from '../departments/department-context'

const mocks = vi.hoisted(() => ({
  rows: [] as Array<Record<string, unknown>>,
  createDraft: vi.fn(),
  fetchChecklistDocuments: vi.fn(),
  fetchChecklistDocumentTypes: vi.fn(),
  performListAction: vi.fn(),
  updateDraft: vi.fn(),
}))

vi.mock('./internship.queries', () => ({
  useInternships: () => ({ data: mocks.rows, isLoading: false, isError: false, refetch: vi.fn() }),
  useCompanies: () => ({ data: [], isLoading: false, isError: false }),
}))

vi.mock('./api/operations', () => ({
  createInternshipDraft: mocks.createDraft,
  fetchInternshipChecklistDocuments: mocks.fetchChecklistDocuments,
  fetchInternshipChecklistDocumentTypes: mocks.fetchChecklistDocumentTypes,
  performInternshipListAction: mocks.performListAction,
  updateInternshipDraft: mocks.updateDraft,
}))

function renderPage(role: 'STUDENT' | 'ACADEMIC', initialEntry = '/') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <QueryClientProvider client={queryClient}>
        <AdminDepartmentProvider queryClient={queryClient}>
          <InternshipListPage role={role} />
        </AdminDepartmentProvider>
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

function internshipRow(status: string) {
  return {
    id: 'i-1',
    companyName: 'KTÜN Teknoloji',
    status,
    startDate: '2026-06-01',
    endDate: '2026-07-15',
  }
}

describe('internship list workflow', () => {
  beforeEach(() => {
    mocks.rows = [internshipRow('ONGOING')]
    mocks.createDraft.mockReset().mockResolvedValue({ id: 'draft-1' })
    mocks.fetchChecklistDocuments.mockReset().mockResolvedValue([])
    mocks.fetchChecklistDocumentTypes.mockReset().mockResolvedValue([])
    mocks.performListAction.mockReset().mockResolvedValue(undefined)
    mocks.updateDraft.mockReset().mockResolvedValue(undefined)
  })

  it('renders scoped internships in a dense institutional table', () => {
    renderPage('STUDENT')
    expect(screen.getByRole('heading', { name: 'Stajlarım' })).toBeVisible()
    expect(screen.getByText('KTÜN Teknoloji')).toBeVisible()
    expect(screen.getByText('Devam ediyor')).toBeVisible()
  })

  it('blocks draft submission while a required external document is not accepted', async () => {
    mocks.rows = [internshipRow('DRAFT')]
    mocks.fetchChecklistDocumentTypes.mockResolvedValue([
      { id: 'type-1', name: 'Staj belgesi', isRequired: true, source: 'EXTERNAL_UPLOAD' },
    ])

    renderPage('STUDENT')

    const submit = await screen.findByRole('button', { name: 'Gönder' })
    await waitFor(() => expect(submit).toBeDisabled())
    expect(mocks.performListAction).not.toHaveBeenCalled()
  })

  it('enables draft submission after all required external documents are accepted', async () => {
    mocks.rows = [internshipRow('DRAFT')]
    mocks.fetchChecklistDocumentTypes.mockResolvedValue([
      { id: 'type-1', name: 'Staj belgesi', isRequired: true, source: 'EXTERNAL_UPLOAD' },
    ])
    mocks.fetchChecklistDocuments.mockResolvedValue([
      { documentTypeId: 'type-1', status: 'ACCEPTED' },
    ])

    renderPage('STUDENT')

    const submit = await screen.findByRole('button', { name: 'Gönder' })
    await waitFor(() => expect(submit).toBeEnabled())
  })

  it('submits a student draft with the entered company and date values', async () => {
    renderPage('STUDENT')
    fireEvent.click(screen.getByRole('button', { name: 'Yeni staj başvurusu' }))
    fireEvent.change(screen.getByLabelText('Kurum ID'), { target: { value: 'company-1' } })
    fireEvent.change(screen.getByLabelText('Başlangıç'), { target: { value: '2026-07-01' } })
    fireEvent.change(screen.getByLabelText('Bitiş'), { target: { value: '2026-08-01' } })
    fireEvent.click(screen.getByRole('button', { name: 'Taslağı oluştur' }))

    await waitFor(() => {
      expect(mocks.createDraft).toHaveBeenCalledWith({
        companyId: 'company-1',
        startDate: '2026-07-01',
        endDate: '2026-08-01',
      })
    })
    expect(screen.queryByLabelText('Kurum ID')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Yeni staj başvurusu' }))
    expect(screen.getByLabelText('Kurum ID')).toHaveValue('company-1')
  })

  it('keeps entered draft values when the panel is canceled and reopened', () => {
    renderPage('STUDENT')
    fireEvent.click(screen.getByRole('button', { name: 'Yeni staj başvurusu' }))
    fireEvent.change(screen.getByLabelText('Kurum ID'), { target: { value: 'company-2' } })
    fireEvent.click(screen.getByRole('button', { name: 'Vazgeç' }))
    expect(screen.queryByLabelText('Kurum ID')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Yeni staj başvurusu' }))
    expect(screen.getByLabelText('Kurum ID')).toHaveValue('company-2')
  })

  it('saves edited values for an existing student draft', async () => {
    mocks.rows = [{ ...internshipRow('DRAFT'), companyId: 'company-old' }]

    renderPage('STUDENT')

    const row = screen.getByRole('row', { name: /KTÜN Teknoloji/ })
    fireEvent.click(within(row).getByRole('button', { name: 'Düzenle' }))
    fireEvent.change(screen.getByLabelText('Kurum ID'), { target: { value: 'company-new' } })
    fireEvent.change(screen.getByLabelText('Başlangıç'), { target: { value: '2026-07-01' } })
    fireEvent.change(screen.getByLabelText('Bitiş'), { target: { value: '2026-08-01' } })
    fireEvent.click(screen.getByRole('button', { name: 'Taslağı kaydet' }))

    await waitFor(() => {
      expect(mocks.updateDraft).toHaveBeenCalledWith('i-1', {
        companyId: 'company-new',
        startDate: '2026-07-01',
        endDate: '2026-08-01',
      })
    })
  })

  it('confirms ongoing internship completion with the existing action name', async () => {
    renderPage('STUDENT')
    fireEvent.click(await screen.findByRole('button', { name: 'Tamamla' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Tamamla' }))

    await waitFor(() => {
      expect(mocks.performListAction).toHaveBeenCalledWith('i-1', 'complete')
    })
  })

  it('confirms withdrawal for a pending student application', async () => {
    mocks.rows = [internshipRow('PENDING_EMPLOYER')]

    renderPage('STUDENT')
    fireEvent.click(await screen.findByRole('button', { name: 'Geri çek' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Geri çek' }))

    await waitFor(() => {
      expect(mocks.performListAction).toHaveBeenCalledWith('i-1', 'withdraw')
    })
  })

  it('shows student identity and hides student-only creation for academic users', () => {
    mocks.rows = [{ ...internshipRow('PENDING_COMMISSION'), studentName: 'Öğrenci Adı', studentId: 'student-1' }]

    renderPage('ACADEMIC')

    expect(screen.getByRole('columnheader', { name: 'Öğrenci' })).toBeInTheDocument()
    expect(screen.getByText('Öğrenci Adı')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Yeni staj başvurusu' })).not.toBeInTheDocument()
  })

  it('limits student row actions to the existing status-specific paths', () => {
    mocks.rows = [
      { ...internshipRow('DRAFT'), id: 'draft', companyName: 'Draft Company' },
      { ...internshipRow('REVISION_REQUESTED'), id: 'revision', companyName: 'Revision Company' },
      { ...internshipRow('PENDING_COMMISSION'), id: 'pending', companyName: 'Pending Company' },
      { ...internshipRow('ONGOING'), id: 'ongoing', companyName: 'Ongoing Company' },
      { ...internshipRow('COMPLETED'), id: 'completed', companyName: 'Completed Company' },
    ]

    renderPage('STUDENT')

    const draftRow = screen.getByRole('row', { name: /Draft Company/ })
    expect(within(draftRow).getByRole('button', { name: 'Düzenle' })).toBeVisible()
    expect(within(draftRow).getByRole('button', { name: 'Gönder' })).toBeVisible()

    const revisionRow = screen.getByRole('row', { name: /Revision Company/ })
    expect(within(revisionRow).getByRole('button', { name: 'Düzenle' })).toBeVisible()
    expect(within(revisionRow).queryByRole('button', { name: 'Gönder' })).not.toBeInTheDocument()
    expect(within(revisionRow).queryByRole('button', { name: 'Geri çek' })).not.toBeInTheDocument()

    const pendingRow = screen.getByRole('row', { name: /Pending Company/ })
    expect(within(pendingRow).getByRole('button', { name: 'Geri çek' })).toBeVisible()

    const ongoingRow = screen.getByRole('row', { name: /Ongoing Company/ })
    expect(within(ongoingRow).getByRole('button', { name: 'Tamamla' })).toBeVisible()

    const completedRow = screen.getByRole('row', { name: /Completed Company/ })
    expect(within(completedRow).queryByRole('button', { name: 'Düzenle' })).not.toBeInTheDocument()
    expect(within(completedRow).queryByRole('button', { name: 'Geri çek' })).not.toBeInTheDocument()
    expect(within(completedRow).queryByRole('button', { name: 'Tamamla' })).not.toBeInTheDocument()
  })

  it('preserves list status labels, tones, and ongoing accessibility text', () => {
    mocks.rows = [
      { ...internshipRow('COMPLETED'), id: 'completed', companyName: 'Completed Status' },
      { ...internshipRow('PENDING_EMPLOYER'), id: 'pending', companyName: 'Pending Status' },
      { ...internshipRow('REJECTED'), id: 'rejected', companyName: 'Rejected Status' },
      { ...internshipRow('ONGOING'), id: 'ongoing', companyName: 'Ongoing Status' },
      { ...internshipRow('UNKNOWN_STATUS'), id: 'unknown', companyName: 'Unknown Status' },
    ]

    renderPage('ACADEMIC')

    const completedRow = screen.getByRole('row', { name: /Completed Status/ })
    expect(within(completedRow).getByText('Arşivlendi / Tamamlandı')).toHaveClass(
      'bg-emerald-100',
    )
    const pendingRow = screen.getByRole('row', { name: /Pending Status/ })
    expect(within(pendingRow).getByText('Firma Kabul Belgesi İncelemesi')).toHaveClass(
      'bg-amber-100',
    )
    const rejectedRow = screen.getByRole('row', { name: /Rejected Status/ })
    expect(within(rejectedRow).getByText('Reddedildi')).toHaveClass('bg-red/10')
    const ongoingRow = screen.getByRole('row', { name: /Ongoing Status/ })
    expect(within(ongoingRow).getByText('Aktif Devam Eden Staj')).toHaveClass('bg-blue-100')
    expect(within(ongoingRow).getByText('Devam ediyor')).toHaveClass('sr-only')
    const unknownRow = screen.getByRole('row', { name: /Unknown Status/ })
    expect(within(unknownRow).getByText('UNKNOWN_STATUS')).toHaveClass('bg-blue-100')
  })

  it('filters, sorts, and paginates the existing client-side list', () => {
    mocks.rows = [
      { ...internshipRow('ONGOING'), id: 'i-1', companyName: 'Beta', startDate: '2026-07-01' },
      { ...internshipRow('PENDING_COMMISSION'), id: 'i-2', companyName: 'Alpha', startDate: '2026-06-01' },
      { ...internshipRow('ONGOING'), id: 'i-3', companyName: 'alpha Labs', startDate: '2026-05-01' },
    ]

    renderPage('STUDENT', '/?search=alpha&sort=date&page=2&pageSize=1')

    expect(screen.getByText('2026-06-01 — 2026-07-15')).toBeInTheDocument()
    expect(screen.queryByText('2026-05-01 — 2026-07-15')).not.toBeInTheDocument()
    expect(screen.queryByText('2026-07-01 — 2026-07-15')).not.toBeInTheDocument()
  })
})
