import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SgkPage } from './SgkPage'

const mocks = vi.hoisted(() => ({
  fetchSgkPage: vi.fn(),
  fetchSgkDocument: vi.fn(),
  updateSgkStatus: vi.fn(),
  uploadSgkDocument: vi.fn(),
}))

vi.mock('../api/sgk', () => ({
  fetchSgkPage: mocks.fetchSgkPage,
  fetchSgkDocument: mocks.fetchSgkDocument,
  updateSgkStatus: mocks.updateSgkStatus,
  uploadSgkDocument: mocks.uploadSgkDocument,
}))

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <SgkPage />
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

function sgkRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'sgk-1',
    studentName: 'Ayşe Yılmaz',
    studentNumber: '2026001',
    companyName: 'Acme Systems',
    startDate: '2026-06-01',
    endDate: '2026-06-20',
    status: 'PENDING',
    ...overrides,
  }
}

describe('SgkPage', () => {
  beforeEach(() => {
    mocks.fetchSgkPage.mockReset().mockResolvedValue({
      items: [sgkRow()],
      total: 1,
      page: 1,
      pageSize: 20,
    })
    mocks.fetchSgkDocument.mockReset().mockResolvedValue(new Blob(['pdf']))
    mocks.updateSgkStatus.mockReset().mockResolvedValue(undefined)
    mocks.uploadSgkDocument.mockReset().mockResolvedValue(undefined)
  })

  afterEach(() => vi.restoreAllMocks())

  it('requests server-filtered paginated SGK rows when search changes', async () => {
    mocks.fetchSgkPage.mockImplementation(async ({ search }: { search?: string }) => ({
      items: search === 'Acme'
        ? [sgkRow()]
        : [
            sgkRow(),
            sgkRow({ id: 'sgk-2', studentName: 'Mehmet Demir', companyName: 'Other Company' }),
          ],
      total: search === 'Acme' ? 1 : 2,
      page: 1,
      pageSize: 20,
    }))

    renderPage()

    expect(await screen.findByText('Ayşe Yılmaz')).toBeVisible()
    expect(screen.getByText('Mehmet Demir')).toBeVisible()
    expect(mocks.fetchSgkPage).toHaveBeenCalledWith({
      page: 1,
      pageSize: 20,
      search: undefined,
    })

    fireEvent.change(screen.getByPlaceholderText('Öğrenci, firma veya durum ara'), {
      target: { value: 'Acme' },
    })

    await waitFor(() =>
      expect(mocks.fetchSgkPage).toHaveBeenCalledWith({
        page: 1,
        pageSize: 20,
        search: 'Acme',
      }),
    )
    expect(await screen.findByText('Ayşe Yılmaz')).toBeVisible()
    await waitFor(() => expect(screen.queryByText('Mehmet Demir')).not.toBeInTheDocument())
  })

  it('updates a row status, preserves the local status label, and refetches rows', async () => {
    renderPage()
    await screen.findByText('Ayşe Yılmaz')

    fireEvent.change(screen.getByLabelText('Durum · sgk-1'), { target: { value: 'SUBMITTED' } })

    await waitFor(() => expect(mocks.updateSgkStatus).toHaveBeenCalledWith('sgk-1', 'SUBMITTED'))
    expect(await screen.findByText('SGK durumu güncellendi.')).toBeVisible()
    expect(screen.getByText('SUBMITTED')).toBeVisible()
    expect(mocks.fetchSgkPage).toHaveBeenCalledTimes(2)
  })

  it('uploads the selected file in the existing FormData field and refetches rows', async () => {
    renderPage()
    await screen.findByText('Ayşe Yılmaz')
    const file = new File(['document'], 'sgk.pdf', { type: 'application/pdf' })

    fireEvent.change(screen.getByLabelText('Belge'), { target: { files: [file] } })

    await waitFor(() => expect(mocks.uploadSgkDocument).toHaveBeenCalledTimes(1))
    const [rowId, formData] = mocks.uploadSgkDocument.mock.calls[0]
    expect(rowId).toBe('sgk-1')
    expect(formData).toBeInstanceOf(FormData)
    expect(formData.get('file')).toBe(file)
    expect(await screen.findByText('SGK belgesi yüklendi.')).toBeVisible()
    expect(mocks.fetchSgkPage).toHaveBeenCalledTimes(2)
  })

  it('downloads an existing document as the current PDF filename', async () => {
    mocks.fetchSgkPage.mockResolvedValue({
      items: [sgkRow({ documentPath: 'sgk/record.pdf' })],
      total: 1,
      page: 1,
      pageSize: 20,
    })
    const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:sgk-document')
    const revokeUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)

    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Belgeyi indir' }))

    await waitFor(() => expect(mocks.fetchSgkDocument).toHaveBeenCalledWith('sgk-1'))
    expect(createUrl).toHaveBeenCalledWith(expect.any(Blob))
    expect(click).toHaveBeenCalledOnce()
    expect(revokeUrl).toHaveBeenCalledWith('blob:sgk-document')
  })

  it('shows the current service error when a status update fails', async () => {
    mocks.updateSgkStatus.mockRejectedValue(new Error('Update denied'))
    renderPage()
    await screen.findByText('Ayşe Yılmaz')

    fireEvent.change(screen.getByLabelText('Durum · sgk-1'), { target: { value: 'SUBMITTED' } })

    expect(await screen.findByRole('alert')).toHaveTextContent('Update denied')
    expect(screen.queryByText('SGK durumu güncellendi.')).not.toBeInTheDocument()
  })

  it('shows the current upload error without reporting success or refetching', async () => {
    mocks.uploadSgkDocument.mockRejectedValue(new Error('Upload denied'))
    renderPage()
    await screen.findByText('Ayşe Yılmaz')

    fireEvent.change(screen.getByLabelText('Belge'), {
      target: { files: [new File(['document'], 'sgk.pdf', { type: 'application/pdf' })] },
    })

    expect(await screen.findByRole('alert')).toHaveTextContent('Upload denied')
    expect(screen.queryByText('SGK belgesi yüklendi.')).not.toBeInTheDocument()
    expect(mocks.fetchSgkPage).toHaveBeenCalledTimes(1)
  })

  it('shows the current download error when the service rejects', async () => {
    mocks.fetchSgkPage.mockResolvedValue({
      items: [sgkRow({ documentPath: 'sgk/record.pdf' })],
      total: 1,
      page: 1,
      pageSize: 20,
    })
    mocks.fetchSgkDocument.mockRejectedValue(new Error('Download denied'))
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Belgeyi indir' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Download denied')
  })
})
