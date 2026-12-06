import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ProfilePasswordChangeModal } from './ProfilePasswordChangeModal'

describe('ProfilePasswordChangeModal', () => {
  it('keeps submit disabled until the password fields match and forwards submit', () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault())
    const props = {
      open: true,
      currentPassword: 'old-password',
      newPassword: 'new-password',
      confirmPassword: 'different-password',
      error: null,
      isChanging: false,
      onCurrentPasswordChange: vi.fn(),
      onNewPasswordChange: vi.fn(),
      onConfirmPasswordChange: vi.fn(),
      onClose: vi.fn(),
      onSubmit,
    }
    const { rerender } = render(<ProfilePasswordChangeModal {...props} />)

    expect(screen.getByText('Şifreler birbiriyle eşleşmiyor')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Şifreyi Güncelle' })).toBeDisabled()

    rerender(<ProfilePasswordChangeModal {...props} confirmPassword="new-password" />)
    const submitButton = screen.getByRole('button', { name: 'Şifreyi Güncelle' })
    expect(submitButton).toBeEnabled()
    fireEvent.click(submitButton)

    expect(onSubmit).toHaveBeenCalledOnce()
  })

  it('forwards input changes and cancel action to the owning page', () => {
    const onCurrentPasswordChange = vi.fn()
    const onNewPasswordChange = vi.fn()
    const onConfirmPasswordChange = vi.fn()
    const onClose = vi.fn()
    render(
      <ProfilePasswordChangeModal
        open
        currentPassword=""
        newPassword=""
        confirmPassword=""
        error="Password error"
        isChanging={false}
        onCurrentPasswordChange={onCurrentPasswordChange}
        onNewPasswordChange={onNewPasswordChange}
        onConfirmPasswordChange={onConfirmPasswordChange}
        onClose={onClose}
        onSubmit={(event) => event.preventDefault()}
      />,
    )

    fireEvent.change(screen.getByLabelText('Mevcut Şifre'), { target: { value: 'current' } })
    fireEvent.change(screen.getByLabelText('Yeni Şifre'), { target: { value: 'new' } })
    fireEvent.change(screen.getByLabelText('Yeni Şifre (Tekrar)'), { target: { value: 'confirm' } })
    fireEvent.click(screen.getByRole('button', { name: 'Vazgeç' }))

    expect(onCurrentPasswordChange).toHaveBeenCalledWith('current')
    expect(onNewPasswordChange).toHaveBeenCalledWith('new')
    expect(onConfirmPasswordChange).toHaveBeenCalledWith('confirm')
    expect(onClose).toHaveBeenCalledOnce()
    expect(screen.getByText('Password error')).toBeVisible()
  })
})
