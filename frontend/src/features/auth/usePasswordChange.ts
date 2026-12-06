import { useState, type FormEvent } from 'react'
import { useToast } from '../../components/ui'
import { normalizeApiError } from '../../lib/api'
import { changePassword } from './auth.service'

export function usePasswordChange() {
  const { addToast } = useToast()
  const [isOpen, setIsOpen] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isChanging, setIsChanging] = useState(false)

  const open = () => {
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setError(null)
    setIsOpen(true)
  }

  const close = () => setIsOpen(false)

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!currentPassword || !newPassword || newPassword !== confirmPassword) return

    if (newPassword.length < 8) {
      setError('Yeni şifre en az 8 karakter olmalıdır.')
      return
    }

    setIsChanging(true)
    setError(null)

    try {
      await changePassword(currentPassword, newPassword)
      addToast({
        variant: 'success',
        title: 'Şifre Güncellendi',
        message: 'Şifreniz başarıyla değiştirildi.',
      })
      setIsOpen(false)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (cause) {
      setError(normalizeApiError(cause).message)
    } finally {
      setIsChanging(false)
    }
  }

  return {
    isOpen,
    currentPassword,
    newPassword,
    confirmPassword,
    error,
    isChanging,
    setCurrentPassword,
    setNewPassword,
    setConfirmPassword,
    open,
    close,
    onSubmit,
  }
}
