import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, normalizeApiError } from '../../../lib/api'
import {
  Button,
  ErrorState,
  Input,
  LoadingState,
  Modal,
  PageHeader,
  Panel,
  useToast,
} from '../../../components/ui'
import { DocumentTitle } from '../../../routes/pages'
import {
  Mail,
  Building,
  Lock,
  Shield,
} from 'lucide-react'
import { ProfilePhotoUpload } from '../../../components/ProfilePhotoUpload'

interface AcademicProfileData {
  id: string
  email: string
  firstName: string
  lastName: string
  role: string
  departmentId: string
  departmentName: string
  facultyName: string
  phone: string
  address: string
  tcKimlik?: string
  profilePhotoPath?: string | null
}

export const AcademicProfilePage: React.FC = () => {
  const { addToast } = useToast()
  const queryClient = useQueryClient()

  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')

  // Password Change Modal State
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [isChangingPassword, setIsChangingPassword] = useState(false)

  const {
    data: profile,
    isLoading,
    isError,
    refetch,
  } = useQuery<AcademicProfileData>({
    queryKey: ['academic', 'profile'],
    queryFn: async () => {
      const res = await api.get<AcademicProfileData>('/academic/profile')
      setPhone(res.data.phone || '')
      setAddress(res.data.address || '')
      return res.data
    },
  })

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload: { phone?: string; address?: string } = {}
      if (phone.trim() !== (profile?.phone || '')) payload.phone = phone.trim()
      if (address.trim() !== (profile?.address || '')) payload.address = address.trim()
      return api.patch('/academic/profile', payload)
    },
    onSuccess: async () => {
      addToast({
        variant: 'success',
        title: 'Başarılı',
        message: 'İletişim bilgileriniz güncellendi.',
      })
      await queryClient.invalidateQueries({ queryKey: ['academic', 'profile'] })
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: 'Güncelleme Hatası',
        message: normalizeApiError(err).message,
      })
    },
  })

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentPassword || !newPassword || newPassword !== confirmPassword) return

    if (newPassword.length < 8) {
      setPasswordError('Yeni şifre en az 8 karakter olmalıdır.')
      return
    }

    setIsChangingPassword(true)
    setPasswordError(null)

    try {
      await api.post('/auth/change-password', {
        currentPassword,
        newPassword,
      })
      addToast({
        variant: 'success',
        title: 'Şifre Güncellendi',
        message: 'Şifreniz başarıyla değiştirildi.',
      })
      setIsPasswordModalOpen(false)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setPasswordError(normalizeApiError(err).message)
    } finally {
      setIsChangingPassword(false)
    }
  }

  if (isLoading) {
    return (
      <>
        <DocumentTitle title="Akademik Profil" />
        <LoadingState label="Profil bilgileri yükleniyor…" />
      </>
    )
  }

  if (isError || !profile) {
    return (
      <>
        <DocumentTitle title="Akademik Profil" />
        <ErrorState
          title="Profil Yüklenemedi"
          message="Akademik profil bilgileri alınırken bir hata oluştu."
          onRetry={() => void refetch()}
        />
      </>
    )
  }

  const isDirty =
    (profile.phone || '') !== phone.trim() ||
    (profile.address || '') !== address.trim()

  const phoneError =
    phone.trim() && !/^[\d\s+\-()]+$/.test(phone.trim())
      ? 'Telefon numarası yalnızca rakam, +, -, boşluk ve parantez içerebilir.'
      : null

  return (
    <>
      <DocumentTitle title="Akademik Profilim" />
      <div className="space-y-6">
        <PageHeader
          title="Akademik Profilim"
          description="Kurumsal kimlik ve iletişim bilgilerinizi bu ekrandan yönetebilirsiniz."
          backHref="/academic/dashboard"
          backLabel="Çalışma alanına dön"
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Identity Card */}
          <Panel title="Kurumsal Kimlik" className="lg:col-span-1">
            <div className="flex flex-col items-center text-center p-4">
              <div className="mb-4">
                <ProfilePhotoUpload
                  currentPhotoPath={profile.profilePhotoPath}
                  initials={`${profile.firstName?.[0] || ''}${profile.lastName?.[0] || ''}`}
                  size="md"
                />
              </div>
              <h3 className="text-lg font-bold text-gray-900">
                {profile.firstName} {profile.lastName}
              </h3>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 mt-1">
                <Shield className="w-3.5 h-3.5" />
                Öğretim Elemanı
              </span>

              <div className="w-full mt-6 space-y-3 text-left border-t border-gray-100 pt-4 text-sm">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Fakülte
                  </span>
                  <p className="font-medium text-gray-900 flex items-center gap-2 mt-0.5">
                    <Building className="w-4 h-4 text-gray-400 shrink-0" />
                    {profile.facultyName}
                  </p>
                </div>
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Birim / Bölüm
                  </span>
                  <p className="font-medium text-navy flex items-center gap-2 mt-0.5">
                    <Building className="w-4 h-4 text-gray-400 shrink-0" />
                    {profile.departmentName ? `${profile.departmentName} / Akademik` : 'Üniversite Geneli / Akademik'}
                  </p>
                </div>
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Kurumsal E-posta
                  </span>
                  <p className="font-medium text-gray-900 flex items-center gap-2 mt-0.5 break-all">
                    <Mail className="w-4 h-4 text-gray-400 shrink-0" />
                    {profile.email}
                  </p>
                </div>
                {profile.tcKimlik && (
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                      T.C. Kimlik No
                    </span>
                    <p className="font-mono text-gray-900 mt-0.5">
                      {profile.tcKimlik.slice(0, 3)}*****{profile.tcKimlik.slice(-2)}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </Panel>

          {/* Contact and Security Details */}
          <div className="lg:col-span-2 space-y-6">
            <Panel
              title="İletişim Bilgileri"
              description="Öğrencileriniz ve idari birimler ile iletişim için güncel bilgilerinizi giriniz."
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  saveMutation.mutate()
                }}
                className="space-y-4"
              >
                <div>
                  <Input
                    label="İletişim Telefonu"
                    id="academic-phone"
                    type="tel"
                    placeholder="0 (5XX) XXX XX XX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    error={phoneError || undefined}
                    helperText={phoneError || "Dahili veya cep telefonu numarası"}
                  />
                </div>

                <div>
                  <label htmlFor="academic-address" className="block text-sm font-medium text-gray-700 mb-1">
                    Ofis / Çalışma Adresi
                  </label>
                  <textarea
                    id="academic-address"
                    rows={3}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/20"
                    placeholder="Fakülte Binası, Kat: 2, Oda: 204"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    id="save-academic-profile-btn"
                    loading={saveMutation.isPending}
                    disabled={!isDirty || Boolean(phoneError) || saveMutation.isPending}
                  >
                    Değişiklikleri Kaydet
                  </Button>
                </div>
              </form>
            </Panel>

            <Panel
              title="Hesap Güvenliği"
              description="Hesabınızın güvenliği için şifrenizi düzenli olarak güncelleyin."
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                    <Lock className="w-4 h-4 text-gray-600" />
                    Giriş Şifresi
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Son güncelleme durumunuza göre şifrenizi yenileyebilirsiniz.
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => {
                    setPasswordError(null)
                    setCurrentPassword('')
                    setNewPassword('')
                    setConfirmPassword('')
                    setIsPasswordModalOpen(true)
                  }}
                >
                  Şifre Değiştir
                </Button>
              </div>
            </Panel>
          </div>
        </div>
      </div>

      {/* Password Change Modal */}
      <Modal
        open={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
        title="Şifre Değiştirme"
      >
        <form onSubmit={handlePasswordChange} className="space-y-4">
          {passwordError && (
            <div className="p-3 bg-red/10 border border-red/20 rounded text-xs text-red">
              {passwordError}
            </div>
          )}

          <Input
            label="Mevcut Şifre"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />

          <Input
            label="Yeni Şifre"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            helperText="En az 8 karakter; büyük harf, küçük harf ve rakam içermelidir."
            required
          />

          <Input
            label="Yeni Şifre (Tekrar)"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={
              confirmPassword && newPassword !== confirmPassword
                ? 'Şifreler birbiriyle eşleşmiyor'
                : undefined
            }
            required
          />

          <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsPasswordModalOpen(false)}
            >
              Vazgeç
            </Button>
            <Button
              type="submit"
              loading={isChangingPassword}
              disabled={
                !currentPassword ||
                !newPassword ||
                newPassword !== confirmPassword ||
                isChangingPassword
              }
            >
              Şifreyi Güncelle
            </Button>
          </div>
        </form>
      </Modal>
    </>
  )
}
