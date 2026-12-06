import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ApplicationWizardFooter } from './ApplicationWizardFooter'

function renderFooter(overrides: Partial<Parameters<typeof ApplicationWizardFooter>[0]> = {}) {
  const props = {
    step: 1 as const,
    isSavingDraft: false,
    isSubmitting: false,
    isNextDisabled: false,
    isSubmitDisabled: false,
    onPrevious: vi.fn(),
    onSaveDraft: vi.fn(),
    onNext: vi.fn(),
    onSubmit: vi.fn(),
    ...overrides,
  }

  return { ...render(<ApplicationWizardFooter {...props} />), props }
}

describe('ApplicationWizardFooter', () => {
  it('shows draft and next actions on early steps and forwards clicks', () => {
    const { props } = renderFooter()

    expect(screen.queryByRole('button', { name: 'Geri' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Taslak Olarak Kaydet' }))
    fireEvent.click(screen.getByRole('button', { name: 'İleri' }))

    expect(props.onSaveDraft).toHaveBeenCalledOnce()
    expect(props.onNext).toHaveBeenCalledOnce()
    expect(screen.getByRole('button', { name: 'İleri' })).toBeEnabled()
  })

  it('shows the back action and keeps draft/next pending states', () => {
    renderFooter({ step: 2, isSavingDraft: true, isNextDisabled: true })

    expect(screen.getByRole('button', { name: 'Geri' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Kaydediliyor...' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'İleri' })).toBeDisabled()
  })

  it('preserves final submission label, disabled state, and callback', () => {
    const { props, rerender } = renderFooter({ step: 3, isSubmitDisabled: true })

    const submitButton = screen.getByRole('button', { name: 'Başvuruyu Tamamla & Gönder' })
    expect(submitButton).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Geri' })).toBeVisible()

    rerender(
      <ApplicationWizardFooter
        {...props}
        isSubmitDisabled={false}
        isSubmitting
      />,
    )
    expect(screen.getByRole('button', { name: 'İletiliyor...' })).toBeDisabled()

    rerender(
      <ApplicationWizardFooter
        {...props}
        isSubmitDisabled={false}
        isSubmitting={false}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Başvuruyu Tamamla & Gönder' }))
    expect(props.onSubmit).toHaveBeenCalledOnce()
  })
})
