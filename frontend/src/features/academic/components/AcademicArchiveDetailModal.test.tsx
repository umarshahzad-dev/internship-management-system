import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { AcademicArchiveItem } from '../api'
import { AcademicArchiveDetailModal } from './AcademicArchiveDetailModal'

const archiveItem: AcademicArchiveItem = {
  id: 'internship-1',
  studentNumber: '2025001',
  studentName: 'Deniz Kaya',
  companyName: 'Örnek A.Ş.',
  startDate: '2025-06-01',
  endDate: '2025-06-30',
  status: 'COMPLETED',
  result: 'PASS',
  finalizedAt: '2025-07-01T00:00:00.000Z',
  academicNote: 'Başarılı değerlendirme',
}

describe('AcademicArchiveDetailModal', () => {
  it('preserves archive details, result, note, download targets and close behavior', () => {
    const onClose = vi.fn()
    const onDownloadDocument = vi.fn()

    render(
      <AcademicArchiveDetailModal
        item={archiveItem}
        onClose={onClose}
        onDownloadDocument={onDownloadDocument}
      />,
    )

    expect(screen.getByText('Deniz Kaya')).toBeVisible()
    expect(screen.getByText('Örnek A.Ş.')).toBeVisible()
    expect(screen.getByText('2025-06-01 — 2025-06-30')).toBeVisible()
    expect(screen.getByText('BAŞARILI (GEÇTİ)')).toBeVisible()
    expect(screen.getByText('Başarılı değerlendirme')).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: 'Staj Defteri PDF' }))
    fireEvent.click(screen.getByRole('button', { name: 'Sicil Fişi PDF' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tümünü ZIP İndir' }))
    expect(onDownloadDocument.mock.calls).toEqual([
      ['/internships/internship-1/staj-defteri', 'staj-defteri-2025001.pdf'],
      ['/internships/internship-1/sicil-fisi', 'sicil-fisi-2025001.pdf'],
      ['/academic/archive/internship-1/export-zip', 'staj-arsiv-2025001.zip'],
    ])

    fireEvent.click(screen.getAllByRole('button', { name: 'Kapat' }).at(-1)!)
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('preserves the failure result and fallback filenames for missing student numbers', () => {
    const onDownloadDocument = vi.fn()
    render(
      <AcademicArchiveDetailModal
        item={{ ...archiveItem, studentNumber: null, result: 'FAIL', academicNote: null }}
        onClose={vi.fn()}
        onDownloadDocument={onDownloadDocument}
      />,
    )

    expect(screen.getByText('BAŞARISIZ (KALDI)')).toBeVisible()
    expect(screen.queryByText('Komisyon Değerlendirme Notu')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Staj Defteri PDF' }))
    expect(onDownloadDocument).toHaveBeenCalledWith(
      '/internships/internship-1/staj-defteri',
      'staj-defteri-ogrenci.pdf',
    )
  })
})
