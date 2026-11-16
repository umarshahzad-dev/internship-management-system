/* oxlint-disable react(set-state-in-effect) */
import { useEffect, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import {
  Button,
  ErrorState,
  LoadingState,
  PageHeader,
  Panel,
  useToast,
} from '../../../components/ui'
import { DocumentTitle } from '../../../routes/pages'
import { normalizeApiError } from '../../../lib/api'
import { invalidateDomainQueries } from '../../../lib/mutation-invalidation'
import { queryClient } from '../../../lib/query-client'
import { queryKeys } from '../../../lib/query-keys'
import { ProfilePasswordChangeModal } from '../components/ProfilePasswordChangeModal'
import { ProfileContactDetailsForm } from '../components/ProfileContactDetailsForm'
import { Lock } from 'lucide-react'
import { changePassword } from '../../auth'
import { fetchCurrentUserProfile, fetchProfileDepartments, updateUserProfile } from '../api/user-profile'
import { formatUnitDepartment } from '../model/profile-formatters'
import { ProfileIdentityCard } from '../components/ProfileIdentityCard'

export function ProfilePage() {
  const { addToast } = useToast()
  const profile = useQuery({
    queryKey: queryKeys.auth.me,
    queryFn: fetchCurrentUserProfile,
  })

  // Department name lookup
  const departmentsQuery = useQuery({
    queryKey: queryKeys.departments.all,
    queryFn: fetchProfileDepartments,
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
          <ProfileIdentityCard
            firstName={profile.data.firstName}
            lastName={profile.data.lastName}
            roleLabel={roleLabel}
            departmentName={departmentName}
            email={profile.data.email}
            profilePhotoPath={profile.data.profilePhotoPath}
          />

          {/* Contact Details & Password */}
          <div className="lg:col-span-2 space-y-6">
            <ProfileContactDetailsForm
              firstName={firstName}
              lastName={lastName}
              phone={phone}
              address={address}
              dirty={dirty}
              isSaving={mutation.isPending}
              onPhoneChange={setPhone}
              onAddressChange={setAddress}
              onSubmit={(event) => {
                event.preventDefault()
                if (dirty) void mutation.mutateAsync()
              }}
            />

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

      <ProfilePasswordChangeModal
        open={isPasswordModalOpen}
        currentPassword={currentPassword}
        newPassword={newPassword}
        confirmPassword={confirmPassword}
        error={passwordError}
        isChanging={isChangingPassword}
        onCurrentPasswordChange={setCurrentPassword}
        onNewPasswordChange={setNewPassword}
        onConfirmPasswordChange={setConfirmPassword}
        onClose={() => setIsPasswordModalOpen(false)}
        onSubmit={handlePasswordChange}
      />
    </>
  )
}
