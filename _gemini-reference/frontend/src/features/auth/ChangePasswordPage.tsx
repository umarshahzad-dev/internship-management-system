import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, ErrorState, Input, PageHeader, Panel, useToast } from '../../components/ui'
import { api, normalizeApiError } from '../../lib/api'
import { useAuth } from './auth-context'
import { DocumentTitle } from '../../routes/pages'

export function ChangePasswordPage() {
  const { user, setSessionUser } = useAuth()
  const navigate = useNavigate()
  const { addToast } = useToast()

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isStrongPassword =
    newPassword.length >= 8 &&
    /[a-z]/.test(newPassword) &&
    /[A-Z]/.test(newPassword) &&
    /\d/.test(newPassword)

  const passwordsMatch = newPassword === confirmPassword
  const canSubmit =
    Boolean(currentPassword) &&
    isStrongPassword &&
    passwordsMatch &&
    !loading

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!canSubmit) return

    if (currentPassword === newPassword) {
      setError('Yeni şifreniz mevcut şifrenizle aynı olamaz.')
      return
    }

    setLoading(true)
    setError(null)

    try {
      await api.post('/auth/change-password', {
        currentPassword,
        newPassword,
      })

      if (user) {
        setSessionUser({
          ...user,
          mustChangePassword: false,
        })
      }

      addToast({
        title: 'Şifreniz güncellendi',
        message: 'Yeni şifreniz başarıyla kaydedildi.',
        variant: 'success',
      })

      navigate('/dashboard', { replace: true })
    } catch (err) {
      const normalized = normalizeApiError(err)
      setError(normalized.message || 'Şifre güncellenirken bir hata oluştu.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <DocumentTitle title="Şifre Değiştir" />
        <div className="text-center mb-6">
          <div className="text-2xl font-bold text-navy">KTÜN</div>
          <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold mt-1">
            Staj Yönetim Sistemi
          </div>
        </div>

        <Panel className="shadow-lg border-neutral-200">
          <PageHeader
            title="Şifre Değiştirme"
            description={
              user?.mustChangePassword
                ? 'Hesabınızın güvenliği için ilk girişte şifrenizi değiştirmeniz gerekmektedir.'
                : 'Mevcut şifrenizi doğrulayarak yeni bir şifre belirleyin.'
            }
          />

          {error && (
            <div className="mb-4">
              <ErrorState
                title="İşlem Başarısız"
                message={error}
                onRetry={() => setError(null)}
              />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 mt-4">
            <Input
              label="Mevcut Şifre"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />

            <Input
              label="Yeni Şifre"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              helperText="En az 8 karakter; büyük harf, küçük harf ve rakam içermelidir."
              error={
                newPassword && !isStrongPassword
                  ? 'Şifre gereksinimleri karşılanmıyor.'
                  : undefined
              }
              required
            />

            <Input
              label="Yeni Şifre (Tekrar)"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={
                confirmPassword && !passwordsMatch
                  ? 'Şifreler birbiriyle eşleşmiyor.'
                  : undefined
              }
              required
            />

            <Button
              type="submit"
              className="w-full mt-2"
              loading={loading}
              disabled={!canSubmit}
            >
              Şifreyi Kaydet ve Devam Et
            </Button>
          </form>
        </Panel>
      </div>
    </div>
  )
}
