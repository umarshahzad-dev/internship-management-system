import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { EmployerEvaluationForm } from './EmployerEvaluationForm'

describe('EmployerEvaluationForm', () => {
  it('renders all existing criteria, gates submission, and forwards field changes', () => {
    const onEmployerNameChange = vi.fn()
    const onGradeChange = vi.fn()
    const onCommentsChange = vi.fn()
    const onSubmit = vi.fn()

    const { rerender } = render(
      <EmployerEvaluationForm
        employerName=""
        grades={{}}
        comments=""
        submitError=""
        showSubmitError={false}
        isSubmitting={false}
        isComplete={false}
        onEmployerNameChange={onEmployerNameChange}
        onGradeChange={onGradeChange}
        onCommentsChange={onCommentsChange}
        onSubmit={onSubmit}
      />,
    )

    const submitButton = screen.getByRole('button', { name: 'Değerlendirmeyi Gönder ve İmzala' })
    expect(submitButton).toBeDisabled()
    for (const label of [
      'Devam durumu',
      'Çaba ve sorumluluk',
      'Zamanında tamamlama',
      'Mesleki davranış',
      'Takım çalışması',
      'Etik ve güvenilirlik',
      'Kendini geliştirme',
    ]) {
      expect(screen.getByLabelText(label)).toBeVisible()
    }

    fireEvent.change(screen.getByLabelText('Yetkili Amir Adı Soyadı'), {
      target: { value: 'Ada' },
    })
    fireEvent.change(screen.getByLabelText('Devam durumu'), { target: { value: 'A' } })
    fireEvent.change(screen.getByLabelText('İşveren Genel Görüş ve Yorumları (İsteğe Bağlı)'), {
      target: { value: 'Yorum' },
    })
    expect(onEmployerNameChange).toHaveBeenCalledWith('Ada')
    expect(onGradeChange).toHaveBeenCalledWith('attendance', 'A')
    expect(onCommentsChange).toHaveBeenCalledWith('Yorum')

    rerender(
      <EmployerEvaluationForm
        employerName="Ada"
        grades={{}}
        comments="Yorum"
        submitError="API error"
        showSubmitError
        isSubmitting={false}
        isComplete
        onEmployerNameChange={onEmployerNameChange}
        onGradeChange={onGradeChange}
        onCommentsChange={onCommentsChange}
        onSubmit={onSubmit}
      />,
    )

    expect(screen.getByText('API error')).toBeVisible()
    expect(submitButton).toBeEnabled()
    fireEvent.click(submitButton)
    expect(onSubmit).toHaveBeenCalledOnce()
  })
})
