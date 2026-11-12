import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { DocumentTypeItem } from '../api'
import { AcademicDocumentTypesTable } from './AcademicDocumentTypesTable'

const documentType: DocumentTypeItem = {
  id: 'type-1',
  departmentId: 'department-1',
  name: 'Acceptance Letter',
  description: 'Upload an employer acceptance letter.',
  isRequired: true,
  source: 'EXTERNAL_UPLOAD',
  allowedFileTypes: ['pdf', 'jpg'],
  maxFileSize: 5,
  displayOrder: 2,
  createdAt: '2026-01-01T00:00:00.000Z',
}

describe('AcademicDocumentTypesTable', () => {
  it('preserves document details, labels, and row action callbacks', () => {
    const onEdit = vi.fn()
    const onDelete = vi.fn()

    render(
      <AcademicDocumentTypesTable
        documentTypes={[documentType]}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    )

    const row = screen.getByRole('row', { name: /Acceptance Letter/ })
    expect(within(row).getByText('2')).toBeVisible()
    expect(within(row).getByText('Acceptance Letter')).toBeVisible()
    expect(within(row).getByText('Upload an employer acceptance letter.')).toBeVisible()
    expect(within(row).getByText('Öğrenci Yükler')).toBeVisible()
    expect(within(row).getByText('pdf, jpg')).toBeVisible()
    expect(within(row).getByText('5 MB')).toBeVisible()
    expect(within(row).getByText('Zorunlu Belge')).toBeVisible()

    fireEvent.click(within(row).getByRole('button', { name: 'Düzenle' }))
    fireEvent.click(within(row).getByRole('button', { name: 'Sil' }))

    expect(onEdit).toHaveBeenCalledWith(documentType)
    expect(onDelete).toHaveBeenCalledWith('type-1')
  })
})
