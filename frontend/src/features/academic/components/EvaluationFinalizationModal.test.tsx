import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { EvaluationFinalizationModal } from './EvaluationFinalizationModal'

const defaultProps = {
  open: true,
  result: 'PASS' as const,
  note: '',
  isPending: false,
  onNoteChange: vi.fn(),
  onClose: vi.fn(),
  onConfirm: vi.fn(),
}

describe('EvaluationFinalizationModal', () => {
  it('shows the existing successful-finalization warning and actions', () => {
    render(<EvaluationFinalizationModal {...defaultProps} />)

    expect(screen.getByRole('heading', { name: 'Stajı Başarılı (GEÇTİ) Kesinleştir' })).toBeVisible()
    expect(screen.getByText(/Bu işlem geri alınamaz/)).toHaveTextContent('TAMAMLANDI')
    expect(screen.getByRole('button', { name: 'Onayla ve Kesinleştir' })).toBeVisible()
  })

  it('shows the existing failure-finalization state and action', () => {
    render(<EvaluationFinalizationModal {...defaultProps} result="FAIL" />)

    expect(screen.getByRole('heading', { name: 'Stajı Başarısız (KALDI) Kesinleştir' })).toBeVisible()
    expect(screen.getByText(/Bu işlem geri alınamaz/)).toHaveTextContent('REDDEDİLDİ')
    expect(screen.getByRole('button', { name: 'Reddet ve Kesinleştir' })).toBeVisible()
  })

  it('passes note edits, close, and confirmation to the owner', () => {
    const props = {
      ...defaultProps,
      onNoteChange: vi.fn(),
      onClose: vi.fn(),
      onConfirm: vi.fn(),
    }
    render(<EvaluationFinalizationModal {...props} />)

    fireEvent.change(screen.getByLabelText('Komisyon Değerlendirme Notu (İsteğe Bağlı)'), {
      target: { value: 'İş günleri tamamlandı.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Vazgeç' }))
    fireEvent.click(screen.getByRole('button', { name: 'Onayla ve Kesinleştir' }))

    expect(props.onNoteChange).toHaveBeenCalledWith('İş günleri tamamlandı.')
    expect(props.onClose).toHaveBeenCalledOnce()
    expect(props.onConfirm).toHaveBeenCalledOnce()
  })

  it('disables confirmation while finalization is pending', () => {
    render(<EvaluationFinalizationModal {...defaultProps} isPending />)

    expect(screen.getByRole('button', { name: 'Onayla ve Kesinleştir' })).toBeDisabled()
  })
})
