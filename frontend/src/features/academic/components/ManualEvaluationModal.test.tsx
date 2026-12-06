import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ManualEvaluationModal } from './ManualEvaluationModal'

const defaultProps = {
  open: true,
  employerName: '',
  grades: {
    attendance: 'A',
    effort: 'A',
    timeliness: 'A',
    conduct: 'A',
    teamwork: 'A',
    ethics: 'A',
    self_improvement: 'A',
  },
  fileName: '',
  isPending: false,
  onEmployerNameChange: vi.fn(),
  onGradeChange: vi.fn(),
  onFileUpload: vi.fn(),
  onClose: vi.fn(),
  onSubmit: vi.fn(),
}

describe('ManualEvaluationModal', () => {
  it('does not render while closed', () => {
    render(<ManualEvaluationModal {...defaultProps} open={false} />)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows the existing evaluation fields and selected values', () => {
    render(<ManualEvaluationModal {...defaultProps} employerName="Ayşe Yılmaz" fileName="sicil.pdf" />)

    expect(screen.getByRole('heading', { name: 'Elden Sicil Fişi Girişi ve Tarama Yükleme' })).toBeVisible()
    expect(screen.getByLabelText('Değerlendiren İş Yeri Yetkilisi / Amir Adı *')).toHaveValue('Ayşe Yılmaz')
    expect(screen.getByLabelText('1. Devam Durumu')).toHaveValue('A')
    expect(screen.getByText('Seçilen dosya: sicil.pdf')).toBeVisible()
    expect(screen.getByText('Taranmış Sicil Fişi Belgesi (PDF, maks 10MB)')).toBeVisible()
  })

  it('passes field, file, close, and submit actions to the owner', () => {
    const props = {
      ...defaultProps,
      onEmployerNameChange: vi.fn(),
      onGradeChange: vi.fn(),
      onFileUpload: vi.fn(),
      onClose: vi.fn(),
      onSubmit: vi.fn(),
    }
    render(<ManualEvaluationModal {...props} />)
    const file = new File(['pdf'], 'evaluation.pdf', { type: 'application/pdf' })
    const fileInput = document.body.querySelector('input[type="file"]')

    if (!fileInput) throw new Error('Expected the existing file input')

    fireEvent.change(screen.getByLabelText('Değerlendiren İş Yeri Yetkilisi / Amir Adı *'), {
      target: { value: 'Mehmet Özkan' },
    })
    fireEvent.change(screen.getByLabelText('1. Devam Durumu'), { target: { value: 'B' } })
    fireEvent.change(fileInput, { target: { files: [file] } })
    fireEvent.click(screen.getByRole('button', { name: 'Vazgeç' }))
    fireEvent.click(screen.getByRole('button', { name: 'Kaydet ve Sisteme Aktar' }))

    expect(props.onEmployerNameChange).toHaveBeenCalledWith('Mehmet Özkan')
    expect(props.onGradeChange).toHaveBeenCalledWith('attendance', 'B')
    expect(props.onFileUpload).toHaveBeenCalledOnce()
    expect(props.onClose).toHaveBeenCalledOnce()
    expect(props.onSubmit).toHaveBeenCalledOnce()
  })

  it('disables submission while the evaluation is pending', () => {
    render(<ManualEvaluationModal {...defaultProps} isPending />)

    expect(screen.getByRole('button', { name: 'Kaydet ve Sisteme Aktar' })).toBeDisabled()
  })
})
