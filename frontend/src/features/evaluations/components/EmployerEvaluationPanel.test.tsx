import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  requestEmployerEvaluationLink: vi.fn(),
  submitManualEmployerEvaluation: vi.fn(),
}))

vi.mock('../api/employer-evaluation-panel', () => mocks)

import { EmployerEvaluationPanel } from './EmployerEvaluationPanel'
import { employerEvaluationCriteria } from '../model/evaluation-criteria'

describe('EmployerEvaluationPanel', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('creates and displays the existing fallback employer evaluation link', async () => {
    mocks.requestEmployerEvaluationLink.mockResolvedValue({ token: 'secure-token' })
    render(<EmployerEvaluationPanel internshipId="internship-1" />)

    fireEvent.click(screen.getByRole('button', { name: 'Değerlendirme bağlantısı oluştur' }))

    const link = await screen.findByRole('link', {
      name: `${window.location.origin}/employer/evaluate/secure-token`,
    })
    expect(link).toHaveAttribute('href', `${window.location.origin}/employer/evaluate/secure-token`)
    expect(mocks.requestEmployerEvaluationLink).toHaveBeenCalledWith('internship-1')
  })

  it('keeps manual evaluation disabled until all criteria and an employer name exist', async () => {
    mocks.submitManualEmployerEvaluation.mockResolvedValue(undefined)
    render(<EmployerEvaluationPanel internshipId="internship-1" />)

    const submit = screen.getByRole('button', { name: 'Manuel değerlendirmeyi kaydet' })
    expect(submit).toBeDisabled()
    fireEvent.change(screen.getByLabelText('İşveren adı'), {
      target: { value: 'Ada Employer' },
    })
    for (const [, label] of employerEvaluationCriteria) {
      fireEvent.change(screen.getByLabelText(label), { target: { value: 'A' } })
    }

    await waitFor(() => expect(submit).toBeEnabled())
    fireEvent.click(submit)

    await waitFor(() =>
      expect(mocks.submitManualEmployerEvaluation).toHaveBeenCalledWith(
        'internship-1',
        {
          employerName: 'Ada Employer',
          grades: Object.fromEntries(
            employerEvaluationCriteria.map(([key]) => [key, { letter: 'A' }]),
          ),
          comments: undefined,
          scannedPdfBase64: undefined,
        },
      ),
    )
  })

  it('keeps link request failures visible in the panel', async () => {
    mocks.requestEmployerEvaluationLink.mockRejectedValue(new Error('Bağlantı oluşturulamadı'))
    render(<EmployerEvaluationPanel internshipId="internship-1" />)

    fireEvent.click(screen.getByRole('button', { name: 'Değerlendirme bağlantısı oluştur' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Bağlantı oluşturulamadı')
  })

  it('encodes the selected scan and calls the completion callback after saving', async () => {
    mocks.submitManualEmployerEvaluation.mockResolvedValue(undefined)
    const onEvaluationSubmitted = vi.fn()
    render(
      <EmployerEvaluationPanel
        internshipId="internship-1"
        onEvaluationSubmitted={onEvaluationSubmitted}
      />,
    )

    fireEvent.change(screen.getByLabelText('İşveren adı'), {
      target: { value: 'Ada Employer' },
    })
    for (const [, label] of employerEvaluationCriteria) {
      fireEvent.change(screen.getByLabelText(label), { target: { value: 'B' } })
    }
    const scannedFile = new File(['pdf bytes'], 'sicil.pdf', { type: 'application/pdf' })
    vi.spyOn(scannedFile, 'arrayBuffer').mockResolvedValue(
      new TextEncoder().encode('pdf bytes').buffer,
    )
    fireEvent.change(screen.getByLabelText('Taranmış sicil fişi (isteğe bağlı)'), {
      target: { files: [scannedFile] },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Manuel değerlendirmeyi kaydet' }))

    await waitFor(() =>
      expect(mocks.submitManualEmployerEvaluation).toHaveBeenCalledWith(
        'internship-1',
        expect.objectContaining({
          scannedPdfBase64: 'cGRmIGJ5dGVz',
          grades: Object.fromEntries(
            employerEvaluationCriteria.map(([key]) => [key, { letter: 'B' }]),
          ),
        }),
      ),
    )
    expect(onEvaluationSubmitted).toHaveBeenCalledOnce()
  })

  it('encodes large >256 KB PDF scans without overflowing the call stack', async () => {
    mocks.submitManualEmployerEvaluation.mockResolvedValue(undefined)
    render(<EmployerEvaluationPanel internshipId="internship-1" />)

    fireEvent.change(screen.getByLabelText('İşveren adı'), {
      target: { value: 'Ada Employer' },
    })
    for (const [, label] of employerEvaluationCriteria) {
      fireEvent.change(screen.getByLabelText(label), { target: { value: 'A' } })
    }

    const largeBytes = new Uint8Array(300 * 1024).fill(65)
    const scannedFile = new File([largeBytes], 'large-sicil.pdf', { type: 'application/pdf' })
    vi.spyOn(scannedFile, 'arrayBuffer').mockResolvedValue(largeBytes.buffer)
    fireEvent.change(screen.getByLabelText('Taranmış sicil fişi (isteğe bağlı)'), {
      target: { files: [scannedFile] },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Manuel değerlendirmeyi kaydet' }))

    await waitFor(() =>
      expect(mocks.submitManualEmployerEvaluation).toHaveBeenCalledWith(
        'internship-1',
        expect.objectContaining({
          scannedPdfBase64: expect.stringMatching(/^QUFBQUFB/),
        }),
      ),
    )
    const submittedPayload = mocks.submitManualEmployerEvaluation.mock.calls[0][1]
    expect(submittedPayload.scannedPdfBase64).toHaveLength((300 * 1024 * 4) / 3)
  })
})
