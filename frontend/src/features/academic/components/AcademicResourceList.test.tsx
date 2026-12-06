import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { ResourceItem } from '../api'
import { AcademicResourceList } from './AcademicResourceList'

describe('AcademicResourceList', () => {
  it('renders resource details and forwards delete and download selections', () => {
    const resource: ResourceItem = {
      id: 'resource-1',
      departmentId: 'department-1',
      title: 'Staj Kılavuzu',
      description: 'Öğrenci için yardımcı doküman',
      filePath: 'resources/guide.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 1024 * 1024,
      uploadedBy: 'academic-1',
      createdAt: '2026-06-01T00:00:00.000Z',
      updatedAt: '2026-06-01T00:00:00.000Z',
    }
    const onDelete = vi.fn()
    const onDownload = vi.fn()
    render(<AcademicResourceList resources={[resource]} onDelete={onDelete} onDownload={onDownload} />)

    expect(screen.getByText('Staj Kılavuzu')).toBeVisible()
    expect(screen.getByText('Öğrenci için yardımcı doküman')).toBeVisible()
    expect(screen.getByText('1 MB')).toBeVisible()
    const card = screen.getByText('Staj Kılavuzu').closest('div.flex.flex-col')
    fireEvent.click(within(card as HTMLElement).getAllByRole('button')[0])
    fireEvent.click(within(card as HTMLElement).getByRole('button', { name: 'İndir' }))

    expect(onDelete).toHaveBeenCalledWith('resource-1')
    expect(onDownload).toHaveBeenCalledWith('resource-1', 'Staj Kılavuzu')
  })
})
