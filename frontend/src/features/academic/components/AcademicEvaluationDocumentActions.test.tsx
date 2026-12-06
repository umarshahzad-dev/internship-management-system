import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AcademicEvaluationDocumentActions } from './AcademicEvaluationDocumentActions'

describe('AcademicEvaluationDocumentActions', () => {
  it('preserves logbook document links and disables the Sicil Fişi before completion', () => {
    const onDownload = vi.fn()
    const onPreview = vi.fn()

    render(
      <AcademicEvaluationDocumentActions
        internshipId="internship-1"
        studentNumber="2026001"
        isCompleted={false}
        onDownload={onDownload}
        onPreview={onPreview}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Staj Defteri PDF' }))
    expect(onDownload).toHaveBeenCalledWith(
      '/internships/internship-1/staj-defteri',
      'staj-defteri-2026001.pdf',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Görüntüle' }))
    expect(onPreview).toHaveBeenCalledWith({
      url: '/internships/internship-1/staj-defteri',
      filename: 'staj-defteri-2026001.pdf',
    })
    expect(screen.getByRole('button', { name: 'Sicil Fişi PDF' })).toBeDisabled()
    expect(onDownload).toHaveBeenCalledTimes(1)
  })

  it('enables Sicil Fişi download and preview only when completed', () => {
    const onDownload = vi.fn()
    const onPreview = vi.fn()

    render(
      <AcademicEvaluationDocumentActions
        internshipId="internship-2"
        studentNumber="2026002"
        isCompleted
        onDownload={onDownload}
        onPreview={onPreview}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Sicil Fişi PDF' }))
    expect(onDownload).toHaveBeenCalledWith(
      '/internships/internship-2/sicil-fisi',
      'sicil-fisi-2026002.pdf',
    )

    fireEvent.click(screen.getAllByRole('button', { name: 'Görüntüle' })[1])
    expect(onPreview).toHaveBeenCalledWith({
      url: '/internships/internship-2/sicil-fisi',
      filename: 'sicil-fisi-2026002.pdf',
    })
  })
})
