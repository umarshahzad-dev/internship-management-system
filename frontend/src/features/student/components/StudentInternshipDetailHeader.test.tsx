import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { StudentInternshipDetail } from '../types'
import { StudentInternshipDetailHeader } from './StudentInternshipDetailHeader'

function createInternship(status: string): StudentInternshipDetail {
  return {
    id: 'internship-1',
    status,
    startDate: '2026-07-01',
    endDate: '2026-08-31',
    isRemote: false,
    scope: ['SOFTWARE'],
    scopeOtherNote: null,
    totalWorkingDays: 40,
    academicNote: null,
    academicFinalizedAt: null,
    company: {
      id: 'company-1',
      name: 'Ar-Ge Mühendislik',
      isVerified: true,
      taxNumber: '1234567890',
      city: 'Konya',
      address: 'Teknokent B Blok',
      industry: 'Yazılım',
      contactEmail: 'contact@arge.com',
      contactPhone: null,
      website: null,
    },
    supervisor: {
      fullName: 'Mehmet Öz',
      branch: 'Yazılım',
      title: 'Takım Lideri',
      email: 'mehmet@arge.com',
    },
    documents: [],
    statusHistory: [],
    employerEvaluation: null,
    employerEvaluationStatus: null,
    employerTokenExpiresAt: null,
  }
}

describe('StudentInternshipDetailHeader', () => {
  it('shows company details, metadata, and the base document actions', () => {
    const onDownloadPdf = vi.fn()
    const onPreviewDocument = vi.fn()

    render(
      <StudentInternshipDetailHeader
        internship={createInternship('PENDING_COMMISSION')}
        onDownloadPdf={onDownloadPdf}
        onPreviewDocument={onPreviewDocument}
      />,
    )

    expect(screen.getByRole('heading', { name: 'Ar-Ge Mühendislik' })).toBeInTheDocument()
    expect(screen.getByText('Doğrulanmış')).toBeInTheDocument()
    expect(screen.getByText('40 Gün')).toBeInTheDocument()
    expect(screen.getByText('Yüz Yüze')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Başvuru Formu' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Zorunlu Staj Belgesi' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Staj Defteri PDF' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Sicil Fişi PDF' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Başvuru Formu' }))
    expect(onDownloadPdf).toHaveBeenCalledWith(
      '/student/internships/internship-1/documents/basvuru-formu',
      'basvuru-formu.pdf',
    )
    fireEvent.click(screen.getAllByRole('button', { name: 'Görüntüle' })[0])
    expect(onPreviewDocument).toHaveBeenCalledWith({
      endpoint: '/student/internships/internship-1/documents/basvuru-formu',
      filename: 'basvuru-formu.pdf',
    })
  })

  it.each(['PENDING_EVALUATION', 'EVALUATION', 'COMPLETED'])(
    'shows the logbook PDF action for %s',
    (status) => {
      render(
        <StudentInternshipDetailHeader
          internship={createInternship(status)}
          onDownloadPdf={vi.fn()}
          onPreviewDocument={vi.fn()}
        />,
      )

      expect(screen.getByRole('button', { name: 'Staj Defteri PDF' })).toBeInTheDocument()
    },
  )

  it('shows the Sicil Fişi PDF only after completion', () => {
    const { rerender } = render(
      <StudentInternshipDetailHeader
        internship={createInternship('PENDING_EVALUATION')}
        onDownloadPdf={vi.fn()}
        onPreviewDocument={vi.fn()}
      />,
    )
    expect(screen.queryByRole('button', { name: 'Sicil Fişi PDF' })).not.toBeInTheDocument()

    rerender(
      <StudentInternshipDetailHeader
        internship={createInternship('COMPLETED')}
        onDownloadPdf={vi.fn()}
        onPreviewDocument={vi.fn()}
      />,
    )
    expect(screen.getByRole('button', { name: 'Sicil Fişi PDF' })).toBeInTheDocument()
  })
})
