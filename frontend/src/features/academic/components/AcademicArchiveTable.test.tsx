import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { AcademicArchiveItem } from '../api'
import { AcademicArchiveTable } from './AcademicArchiveTable'

const archiveItem: AcademicArchiveItem = {
  id: 'internship-1',
  studentNumber: '2025001',
  studentName: 'Deniz Kaya',
  companyName: 'Örnek A.Ş.',
  startDate: '2025-06-01',
  endDate: '2025-06-30',
  status: 'COMPLETED',
  result: 'PASS',
  finalizedAt: null,
  academicNote: null,
}

describe('AcademicArchiveTable', () => {
  it('preserves result labels, detail selection and document download targets', () => {
    const onSelectDetail = vi.fn()
    const onDownloadDocument = vi.fn()

    render(
      <AcademicArchiveTable
        items={[archiveItem]}
        onSelectDetail={onSelectDetail}
        onDownloadDocument={onDownloadDocument}
      />,
    )

    expect(screen.getByText('Başarılı (Geçti)')).toBeVisible()
    expect(screen.getByText('—')).toBeVisible()
    fireEvent.click(screen.getByTitle('Detayları Görüntüle'))
    expect(onSelectDetail).toHaveBeenCalledWith(archiveItem)

    fireEvent.click(screen.getByTitle('Staj Defteri PDF İndir'))
    fireEvent.click(screen.getByTitle('Sicil Fişi PDF İndir'))
    fireEvent.click(screen.getByTitle('Tüm Belgeleri ZIP Olarak İndir'))
    expect(onDownloadDocument.mock.calls).toEqual([
      ['/internships/internship-1/staj-defteri', 'staj-defteri-2025001.pdf'],
      ['/internships/internship-1/sicil-fisi', 'sicil-fisi-2025001.pdf'],
      ['/academic/archive/internship-1/export-zip', 'staj-arsiv-2025001.zip'],
    ])
  })

  it('preserves failure labeling and fallback download names', () => {
    const onDownloadDocument = vi.fn()

    render(
      <AcademicArchiveTable
        items={[{ ...archiveItem, studentNumber: null, result: 'FAIL' }]}
        onSelectDetail={vi.fn()}
        onDownloadDocument={onDownloadDocument}
      />,
    )

    expect(screen.getByText('Başarısız (Kaldı)')).toBeVisible()
    fireEvent.click(screen.getByTitle('Staj Defteri PDF İndir'))
    expect(onDownloadDocument).toHaveBeenCalledWith(
      '/internships/internship-1/staj-defteri',
      'staj-defteri-ogrenci.pdf',
    )
  })
})
