import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  downloadBlob: vi.fn(),
  fetchGeneratedPdf: vi.fn(),
  fetchPdfStudentOptions: vi.fn(),
}))

vi.mock('../../../lib/download-blob', () => ({
  downloadBlob: mocks.downloadBlob,
}))

vi.mock('../api/pdf-download', () => ({
  fetchGeneratedPdf: mocks.fetchGeneratedPdf,
  fetchPdfStudentOptions: mocks.fetchPdfStudentOptions,
}))

import { PdfDownloadPage } from './PdfDownloadPage'

function renderPage(role: string, title: string, endpoint: string, filename: string) {
  return render(
    <MemoryRouter initialEntries={['/internships/internship-1/document']}>
      <Routes>
        <Route
          path="/internships/:id/document"
          element={
            <PdfDownloadPage
              role={role}
              title={title}
              endpoint={endpoint}
              filename={filename}
            />
          }
        />
      </Routes>
    </MemoryRouter>,
  )
}

describe('PdfDownloadPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.fetchGeneratedPdf.mockResolvedValue(new Blob(['pdf']))
    mocks.fetchPdfStudentOptions.mockResolvedValue([])
  })

  it('replaces the internship id, downloads the returned PDF, and keeps the supplied filename', async () => {
    const blob = new Blob(['document'])
    mocks.fetchGeneratedPdf.mockResolvedValue(blob)

    renderPage(
      'STUDENT',
      'Staj defteri',
      '/internships/:id/staj-defteri',
      'staj-defteri.pdf',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Staj defteri PDF indir' }))

    await waitFor(() =>
      expect(mocks.fetchGeneratedPdf).toHaveBeenCalledWith(
        '/internships/internship-1/staj-defteri',
      ),
    )
    await waitFor(() =>
      expect(mocks.downloadBlob).toHaveBeenCalledWith(blob, 'staj-defteri.pdf'),
    )
    expect(mocks.fetchPdfStudentOptions).not.toHaveBeenCalled()
  })

  it('filters admin student options and appends the encoded student id for the required-stay document', async () => {
    const blob = new Blob(['required document'])
    mocks.fetchPdfStudentOptions.mockResolvedValue([
      { id: 'student & 1', firstName: 'Ada', lastName: 'Yılmaz', role: 'STUDENT' },
      { id: 'academic-1', firstName: 'Deniz', lastName: 'Kaya', role: 'ACADEMIC' },
    ])
    mocks.fetchGeneratedPdf.mockResolvedValue(blob)

    renderPage(
      'ADMIN',
      'Zorunlu Staj Belgesi',
      '/internships/documents/zorunlu-staj-belgesi',
      'zorunlu-staj-belgesi.pdf',
    )

    const studentSelect = await screen.findByLabelText('Öğrenci seçin')
    expect(screen.getByRole('option', { name: 'Ada Yılmaz' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Deniz Kaya' })).not.toBeInTheDocument()
    const downloadButton = screen.getByRole('button', {
      name: 'Zorunlu Staj Belgesi PDF indir',
    })
    expect(downloadButton).toBeDisabled()

    fireEvent.change(studentSelect, { target: { value: 'student & 1' } })
    expect(downloadButton).toBeEnabled()
    fireEvent.click(downloadButton)

    await waitFor(() =>
      expect(mocks.fetchGeneratedPdf).toHaveBeenCalledWith(
        '/internships/documents/zorunlu-staj-belgesi?studentId=student%20%26%201',
      ),
    )
    await waitFor(() =>
      expect(mocks.downloadBlob).toHaveBeenCalledWith(
        blob,
        'zorunlu-staj-belgesi.pdf',
      ),
    )
  })

  it('shows the current failure message and allows retrying a failed generation', async () => {
    const blob = new Blob(['retry result'])
    mocks.fetchGeneratedPdf
      .mockRejectedValueOnce(new Error('PDF generation failed'))
      .mockResolvedValueOnce(blob)

    renderPage(
      'STUDENT',
      'Sicil fişi',
      '/internships/:id/sicil-fisi',
      'sicil-fisi.pdf',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Sicil fişi PDF indir' }))

    expect(await screen.findByRole('alert', { name: 'Belge oluşturulamadı' })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Tekrar dene' }))

    await waitFor(() =>
      expect(mocks.fetchGeneratedPdf).toHaveBeenCalledTimes(2),
    )
    await waitFor(() =>
      expect(mocks.downloadBlob).toHaveBeenCalledWith(blob, 'sicil-fisi.pdf'),
    )
    expect(screen.queryByRole('alert', { name: 'Belge oluşturulamadı' })).not.toBeInTheDocument()
  })
})
