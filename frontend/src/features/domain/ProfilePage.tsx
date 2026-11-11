/* oxlint-disable react(set-state-in-effect) */
import { useEffect, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import {
  Button,
  ErrorState,
  Input,
  LoadingState,
  Modal,
  PageHeader,
  Panel,
  useToast,
} from '../../components/ui'
import { DocumentTitle } from '../../routes/pages'
import { api, normalizeApiError } from '../../lib/api'
import { invalidateDomainQueries } from '../../lib/mutation-invalidation'
import { queryClient } from '../../lib/query-client'
import { queryKeys } from '../../lib/query-keys'
import { ProfilePhotoUpload } from '../../components/ProfilePhotoUpload'
import { Building, Lock, Mail, Shield } from 'lucide-react'
import { changePassword } from '../auth/auth.service'
import { updateUserProfile } from './api/user-profile'

interface UserProfileResponse {
  id: string
  email: string
  firstName: string
  lastName: string
  role: string
  departmentId: string | null
  departmentName?: string | null
  profilePhotoPath: string | null
  phone?: string | null
  address?: string | null
}

export function formatUnitDepartment(role?: string, departmentName?: string | null): string {
  if (role === 'ADMIN') {
    return 'Üniversite Geneli / Admin'
  }
  if (role === 'ADMINISTRATIVE') {
    return departmentName
      ? `${departmentName} / Bölüm İdari İşler`
      : 'Üniversite Geneli / Bölüm İdari İşler'
  }
  if (role === 'ACADEMIC') {
    return departmentName
      ? `${departmentName} / Akademik`
      : 'Üniversite Geneli / Akademik'
  }
  if (role === 'STUDENT') {
    return departmentName
      ? `${departmentName} / Öğrenci`
      : 'Üniversite Geneli / Öğrenci'
  }
  return departmentName || 'Üniversite Geneli'
}

export function ProfilePage() {
  const { addToast } = useToast()
  const profile = useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: async () => (await api.get<UserProfileResponse>('/auth/me')).data,
  })

  // Department name lookup
  const departmentsQuery = useQuery({
    queryKey: queryKeys.departments.all,
    queryFn: async () => {
      const res = await api.get<{ items?: Array<{ id: string; name: string }> }>('/departments')
      return res.data.items || []
    },
    enabled: Boolean(profile.data?.departmentId && !profile.data?.departmentName),
  })

  const rawDepartmentName =
    profile.data?.departmentName ||
    departmentsQuery.data?.find((d) => d.id === profile.data?.departmentId)?.name ||
    null

  const departmentName = formatUnitDepartment(profile.data?.role, rawDepartmentName)

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [initial, setInitial] = useState({ firstName: '', lastName: '', phone: '', address: '' })

  // Password Modal
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [isChangingPassword, setIsChangingPassword] = useState(false)

  useEffect(() => {
    if (profile.data) {
      const next = {
        firstName: profile.data.firstName ?? '',
        lastName: profile.data.lastName ?? '',
        phone: profile.data.phone ?? '',
        address: profile.data.address ?? '',
      }
      setFirstName(next.firstName)
      setLastName(next.lastName)
      setPhone(next.phone)
      setAddress(next.address)
      setInitial(next)
    }
  }, [profile.data])

  const mutation = useMutation({
    mutationFn: () =>
      updateUserProfile({
        phone: phone.trim() || null,
        address: address.trim() || null,
      }),
    onSuccess: async () => {
      setInitial({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        address: address.trim(),
      })
      addToast({ variant: 'success', title: 'Başarılı', message: 'Profil bilgileri güncellendi.' })
      await invalidateDomainQueries(queryClient, [queryKeys.auth.me, ['profile']])
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: 'Hata',
        message: normalizeApiError(err).message || 'Profil güncellenemedi.',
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
      await changePassword(currentPassword, newPassword)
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

  if (profile.isLoading) {
    return (
      <>
        <DocumentTitle title="Profilim" />
        <LoadingState label="Profil yükleniyor" />
      </>
    )
  }

  if (profile.isError || !profile.data) {
    return (
      <>
        <DocumentTitle title="Profilim" />
        <ErrorState
          title="Profil alınamadı"
          message="Profil bilgileri yüklenirken bir sorun oluştu."
          onRetry={() => void profile.refetch()}
        />
      </>
    )
  }

  const dirty =
    firstName.trim() !== initial.firstName ||
    lastName.trim() !== initial.lastName ||
    phone.trim() !== initial.phone ||
    address.trim() !== initial.address

  const roleLabel =
    profile.data.role === 'ADMIN'
      ? 'Sistem Yöneticisi'
      : profile.data.role === 'ADMINISTRATIVE'
        ? 'İdari Personel'
        : profile.data.role

  return (
    <>
      <DocumentTitle title="Profilim" />
      <div className="space-y-6">
        <PageHeader
          title="Profilim"
          description="Kurumsal kimlik ve iletişim bilgilerinizi bu ekrandan yönetebilirsiniz."
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Identity Card */}
          <Panel title="Kurumsal Kimlik" className="lg:col-span-1">
            <div className="flex flex-col items-center text-center p-4">
              <div className="mb-4">
                <ProfilePhotoUpload
                  currentPhotoPath={profile.data.profilePhotoPath}
                  initials={`${profile.data.firstName?.[0] || ''}${profile.data.lastName?.[0] || ''}`}
                  size="md"
                />
              </div>
              <h3 className="text-lg font-bold text-gray-900">
                {profile.data.firstName} {profile.data.lastName}
              </h3>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-navy/10 text-navy mt-1">
                <Shield className="w-3.5 h-3.5" />
                {roleLabel}
              </span>

              <div className="w-full mt-6 space-y-3 text-left border-t border-gray-100 pt-4 text-sm">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Birim / Bölüm
                  </span>
                  <p className="font-medium text-navy flex items-center gap-2 mt-0.5">
                    <Building className="w-4 h-4 text-gray-400 shrink-0" />
                    {departmentName}
                  </p>
                </div>
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Kurumsal E-posta
                  </span>
                  <p className="font-medium text-gray-900 flex items-center gap-2 mt-0.5 break-all">
                    <Mail className="w-4 h-4 text-gray-400 shrink-0" />
                    {profile.data.email}
                  </p>
                </div>
              </div>
            </div>
          </Panel>

          {/* Contact Details & Password */}
          <div className="lg:col-span-2 space-y-6">
            <Panel
              title="Kişisel ve İletişim Bilgileri"
              description="Sistem bildirimleri ve kurum içi iletişim için bilgilerinizi güncel tutun."
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (dirty) void mutation.mutateAsync()
                }}
                className="space-y-4"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Ad"
                    value={firstName}
                    disabled
                    helperText="Ad ve soyad kurumsal kayıtlardan gelir, değiştirilemez."
                  />
                  <Input
                    label="Soyad"
                    value={lastName}
                    disabled
                  />
                </div>

                <div>
                  <Input
                    label="İletişim Telefonu"
                    type="tel"
                    placeholder="0 (5XX) XXX XX XX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    helperText="Dahili veya cep telefonu numarası"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    İkametgah / Ofis Adresi
                  </label>
                  <textarea
                    rows={3}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/20"
                    placeholder="Bina, Kat, Oda no veya İkamet adresi"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    type="submit"
                    id="save-profile-btn"
                    disabled={!dirty || mutation.isPending}
                    loading={mutation.isPending}
                  >
                    Değişiklikleri kaydet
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
                  <h4 className="text-sm font-semibold text-gray-900">Giriş Şifresi</h4>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Son güncelleme durumunuza göre şifrenizi buradan değiştirebilirsiniz.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  id="open-password-modal-btn"
                  onClick={() => {
                    setCurrentPassword('')
                    setNewPassword('')
                    setConfirmPassword('')
                    setPasswordError(null)
                    setIsPasswordModalOpen(true)
                  }}
                >
                  <Lock className="w-4 h-4 mr-2" />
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
            id="current-password-input"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />

          <Input
            label="Yeni Şifre"
            type="password"
            id="new-password-input"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            helperText="En az 8 karakter; büyük harf, küçük harf ve rakam içermelidir."
            required
          />

          <Input
            label="Yeni Şifre (Tekrar)"
            type="password"
            id="confirm-password-input"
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
              id="submit-password-btn"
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
