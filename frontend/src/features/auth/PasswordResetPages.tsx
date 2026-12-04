import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button, ErrorState, Input, PageHeader, Panel } from '../../components/ui'
import { PublicLayout } from '../../layout/PublicLayout'
import { normalizeApiError } from '../../lib/api'
import { DocumentTitle } from '../../components/ui'
import { confirmPasswordReset, requestPasswordReset } from './auth.service'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')

  async function submit() {
    setState('loading')
    try {
      await requestPasswordReset(email.trim())
      setState('success')
    } catch (error) {
      setMessage(normalizeApiError(error).message)
      setState('error')
    }
  }

  return (
    <PublicLayout>
      <main className="mx-auto flex min-h-screen max-w-xl items-center p-6">
        <div className="w-full">
          <DocumentTitle title="Şifre yenileme" />
          <PageHeader
            title="Şifre yenileme"
            description="Kurumsal hesabınıza bağlı e-posta adresine yenileme bağlantısı gönderin."
          />
          <Panel title="E-posta adresi">
            {state === 'success' ? (
              <p
                className="border-l-4 border-gold bg-gold/10 px-4 py-3 text-sm text-navy"
                role="status"
              >
                E-posta adresiniz kayıtlıysa yenileme bağlantısı gönderildi.
              </p>
            ) : state === 'error' ? (
              <ErrorState
                title="İstek tamamlanamadı"
                message={message}
                onRetry={() => setState('idle')}
              />
            ) : (
              <>
                <Input
                  label="E-posta adresi"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
                <Button
                  className="mt-4"
                  loading={state === 'loading'}
                  disabled={!email.trim()}
                  onClick={() => void submit()}
                >
                  Yenileme bağlantısı gönder
                </Button>
              </>
            )}
          </Panel>
        </div>
      </main>
    </PublicLayout>
  )
}

export function ResetPasswordPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [state, setState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const isStrongPassword =
    password.length >= 8 && /[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password)

  async function submit() {
    if (!token || !isStrongPassword || password !== confirm) return
    setState('loading')
    try {
      await confirmPasswordReset(token, password)
      setState('success')
    } catch (error) {
      setMessage(normalizeApiError(error).message)
      setState('error')
    }
  }

  return (
    <PublicLayout>
      <main className="mx-auto flex min-h-screen max-w-xl items-center p-6">
        <div className="w-full">
          <DocumentTitle title="Şifreyi yenile" />
          <PageHeader title="Şifreyi yenile" description="Yeni şifrenizi belirleyin." />
          <Panel title="Yeni şifre">
            {state === 'success' ? (
              <p
                className="border-l-4 border-gold bg-gold/10 px-4 py-3 text-sm text-navy"
                role="status"
              >
                Şifreniz güncellendi. Yeni şifrenizle giriş yapabilirsiniz.
              </p>
            ) : state === 'error' ? (
              <ErrorState
                title="Şifre güncellenemedi"
                message={message}
                onRetry={() => setState('idle')}
              />
            ) : !token ? (
              <ErrorState title="Geçersiz bağlantı" message="Şifre yenileme tokenı bulunamadı." />
            ) : (
              <>
                <Input
                  label="Yeni şifre"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  helperText="En az 8 karakter; en az bir büyük harf, küçük harf ve rakam kullanın."
                  error={password && !isStrongPassword ? 'Şifre gereksinimleri karşılanmıyor.' : undefined}
                />
                <Input
                  className="mt-3"
                  label="Yeni şifre (tekrar)"
                  type="password"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                  error={confirm && password !== confirm ? 'Şifreler eşleşmiyor.' : undefined}
                />
                <Button
                  className="mt-4"
                  loading={state === 'loading'}
                  disabled={!isStrongPassword || password !== confirm}
                  onClick={() => void submit()}
                >
                  Şifreyi güncelle
                </Button>
              </>
            )}
          </Panel>
        </div>
      </main>
    </PublicLayout>
  )
}
