import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { EvaluationRevisionModal } from './EvaluationRevisionModal'

const defaultProps = {
  open: true,
  reason: '',
  isPending: false,
  onReasonChange: vi.fn(),
  onClose: vi.fn(),
  onSubmit: vi.fn(),
}

describe('EvaluationRevisionModal', () => {
  it('does not render while closed', () => {
    render(<EvaluationRevisionModal {...defaultProps} open={false} />)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows the existing revision instructions and current reason', () => {
    render(<EvaluationRevisionModal {...defaultProps} reason="Lütfen günleri açıklayın." />)

    expect(screen.getByRole('heading', { name: 'Staj Defteri Düzeltme Talebi' })).toBeVisible()
    expect(screen.getByText(/en az 10 karakter/)).toBeVisible()
    expect(screen.getByLabelText('Düzeltme Gerekçesi *')).toHaveValue('Lütfen günleri açıklayın.')
  })

  it('passes reason edits, close, and submit actions to the owner', () => {
    const props = {
      ...defaultProps,
      onReasonChange: vi.fn(),
      onClose: vi.fn(),
      onSubmit: vi.fn(),
    }
    render(<EvaluationRevisionModal {...props} />)

    fireEvent.change(screen.getByLabelText('Düzeltme Gerekçesi *'), {
      target: { value: 'Açıklamayı genişletin.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Vazgeç' }))
    fireEvent.click(screen.getByRole('button', { name: 'Düzeltme Talebini Gönder' }))

    expect(props.onReasonChange).toHaveBeenCalledWith('Açıklamayı genişletin.')
    expect(props.onClose).toHaveBeenCalledOnce()
    expect(props.onSubmit).toHaveBeenCalledOnce()
  })

  it('disables submission while revision is pending', () => {
    render(<EvaluationRevisionModal {...defaultProps} isPending />)

    expect(screen.getByRole('button', { name: 'Düzeltme Talebini Gönder' })).toBeDisabled()
  })
})
