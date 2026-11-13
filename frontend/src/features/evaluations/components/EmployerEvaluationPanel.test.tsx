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
})
