import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InternshipDocumentsPage } from './InternshipDocumentsPage'

const mocks = vi.hoisted(() => ({
  fetchDocuments: vi.fn(),
  fetchDocumentTypes: vi.fn(),
  reviewDocument: vi.fn(),
  uploadDocument: vi.fn(),
}))

vi.mock('../api/documents', () => ({
  fetchInternshipDocuments: mocks.fetchDocuments,
  fetchRequiredDocumentTypes: mocks.fetchDocumentTypes,
  reviewApplicationDocument: mocks.reviewDocument,
  uploadInternshipDocument: mocks.uploadDocument,
}))

const documentType = {
  id: 'type-1',
  name: 'Zorunlu staj belgesi',
  isRequired: true,
}

const applicationDocument = {
  id: 'document-1',
  documentTypeId: 'type-1',
  documentTypeName: 'Zorunlu staj belgesi',
  originalFilename: 'staj-belgesi.pdf',
  status: 'PENDING',
  versionNumber: 1,
}

function renderDocuments(role: 'STUDENT' | 'ACADEMIC' | 'ADMIN') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  const rendered = render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/internships/internship-1/documents']}>
        <Routes>
          <Route
            path="/internships/:id/documents"
            element={<InternshipDocumentsPage role={role} />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )

  return { ...rendered, queryClient }
}

describe('InternshipDocumentsPage', () => {
  beforeEach(() => {
    mocks.fetchDocuments.mockReset().mockResolvedValue([applicationDocument])
    mocks.fetchDocumentTypes.mockReset().mockResolvedValue([documentType])
    mocks.reviewDocument.mockReset().mockResolvedValue(undefined)
    mocks.uploadDocument.mockReset().mockResolvedValue(undefined)
  })

  it('lets a student upload a selected document type and creates multipart form data', async () => {
    const { queryClient } = renderDocuments('STUDENT')
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries')

    expect(await screen.findByText('PENDING · v1')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Kabul et' })).not.toBeInTheDocument()

    const fileInput = screen.getByLabelText('Belge dosyası')
    expect(fileInput).toBeDisabled()
    fireEvent.change(screen.getByLabelText('Belge türü'), {
      target: { value: 'type-1' },
    })
    expect(fileInput).toBeEnabled()

    fireEvent.change(fileInput, {
      target: { files: [new File(['pdf-content'], 'new-document.pdf', { type: 'application/pdf' })] },
    })

    await waitFor(() => expect(mocks.uploadDocument).toHaveBeenCalledOnce())
    const [internshipId, formData] = mocks.uploadDocument.mock.calls[0]
    expect(internshipId).toBe('internship-1')
    expect(formData).toBeInstanceOf(FormData)
    expect(formData.get('documentTypeId')).toBe('type-1')
    expect(formData.get('file')).toBeInstanceOf(File)
    await waitFor(() =>
      expect(invalidateQueries).toHaveBeenCalledWith({
        queryKey: ['internships', 'internship-1', 'documents'],
      }),
    )
  })

  it('lets an academic reviewer accept a pending document', async () => {
    const { queryClient } = renderDocuments('ACADEMIC')
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries')

    fireEvent.click(await screen.findByRole('button', { name: 'Kabul et' }))

    await waitFor(() => {
      expect(mocks.reviewDocument).toHaveBeenCalledWith('document-1', 'accept', undefined)
    })
    expect(await screen.findByText('Belge kabul edildi.')).toBeInTheDocument()
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['internships', 'internship-1', 'documents'],
    })
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['document-types'],
    })
  })

  it('does not offer review actions to non-academic roles and disables already reviewed documents', async () => {
    mocks.fetchDocuments.mockResolvedValueOnce([
      { ...applicationDocument, status: 'ACCEPTED' },
    ])
    const { unmount } = renderDocuments('ACADEMIC')

    expect(await screen.findByRole('button', { name: 'Kabul et' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Reddet' })).toBeDisabled()
    unmount()

    renderDocuments('ADMIN')

    expect(await screen.findByText('PENDING')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Kabul et' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reddet' })).not.toBeInTheDocument()
  })

  it('shows the current review error without reporting success', async () => {
    mocks.reviewDocument.mockRejectedValueOnce(new Error('Review failed'))
    renderDocuments('ACADEMIC')

    fireEvent.click(await screen.findByRole('button', { name: 'Kabul et' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Review failed')
    expect(screen.queryByText('Belge kabul edildi.')).not.toBeInTheDocument()
  })

  it('keeps client-side document search and pagination', async () => {
    const documents = Array.from({ length: 21 }, (_, index) => ({
      ...applicationDocument,
      id: `document-${index}`,
      originalFilename: index === 20 ? 'needle.pdf' : `document-${index}.pdf`,
      versionNumber: index + 1,
    }))
    mocks.fetchDocuments.mockResolvedValueOnce(documents)
    renderDocuments('STUDENT')

    expect(await screen.findByText('document-0.pdf')).toBeInTheDocument()
    expect(screen.queryByText('needle.pdf')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Sayfa 2' }))
    expect(await screen.findByText('needle.pdf')).toBeInTheDocument()

    fireEvent.change(screen.getByRole('searchbox', { name: 'Ara' }), {
      target: { value: 'needle' },
    })

    expect(await screen.findByText('needle.pdf')).toBeInTheDocument()
    expect(screen.queryByText('document-0.pdf')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sayfa 1' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('keeps document read retry and recovery', async () => {
    mocks.fetchDocuments
      .mockRejectedValueOnce(new Error('Read failed'))
      .mockResolvedValueOnce([applicationDocument])
    renderDocuments('STUDENT')

    fireEvent.click(await screen.findByRole('button', { name: 'Tekrar dene' }))

    expect(await screen.findByText('staj-belgesi.pdf')).toBeInTheDocument()
    expect(mocks.fetchDocuments).toHaveBeenCalledTimes(2)
  })

  it('requires and trims a rejection reason before submitting', async () => {
    renderDocuments('ACADEMIC')

    fireEvent.click(await screen.findByRole('button', { name: 'Reddet' }))
    const confirm = screen.getByRole('button', { name: 'Reddet' })
    expect(confirm).toBeDisabled()

    fireEvent.change(screen.getByLabelText('Red gerekçesi'), {
      target: { value: '  Eksik imza  ' },
    })
    expect(confirm).toBeEnabled()
    fireEvent.click(confirm)

    await waitFor(() => {
      expect(mocks.reviewDocument).toHaveBeenCalledWith(
        'document-1',
        'reject',
        'Eksik imza',
      )
    })
    expect(await screen.findByText('Belge reddedildi.')).toBeInTheDocument()
  })
})
