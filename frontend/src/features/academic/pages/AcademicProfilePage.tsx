import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { normalizeApiError } from '../../../lib/api'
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
import { Lock } from 'lucide-react'
import { usePasswordChange } from '../../auth'
import { fetchAcademicProfile, updateAcademicProfile } from '../api'
import type { AcademicProfileData } from '../api'
import { AcademicContactForm } from '../components/AcademicContactForm'
import { AcademicIdentityCard } from '../components/AcademicIdentityCard'

export const AcademicProfilePage: React.FC = () => {
  const { addToast } = useToast()
  const queryClient = useQueryClient()

  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')

  const passwordChange = usePasswordChange()

  const {
    data: profile,
    isLoading,
    isError,
    refetch,
  } = useQuery<AcademicProfileData>({
    queryKey: ['academic', 'profile'],
    queryFn: async () => {
      const profileData = await fetchAcademicProfile()
      setPhone(profileData.phone || '')
      setAddress(profileData.address || '')
      return profileData
    },
  })

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload: { phone?: string; address?: string } = {}
      if (phone.trim() !== (profile?.phone || '')) payload.phone = phone.trim()
      if (address.trim() !== (profile?.address || '')) payload.address = address.trim()
      return updateAcademicProfile(payload)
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
          <AcademicIdentityCard profile={profile} />

          {/* Contact and Security Details */}
          <div className="lg:col-span-2 space-y-6">
            <AcademicContactForm
              phone={phone}
              address={address}
              phoneError={phoneError}
              isDirty={isDirty}
              isSaving={saveMutation.isPending}
              onPhoneChange={setPhone}
              onAddressChange={setAddress}
              onSave={() => saveMutation.mutate()}
            />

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
                  onClick={passwordChange.open}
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
        open={passwordChange.isOpen}
        onClose={passwordChange.close}
        title="Şifre Değiştirme"
      >
        <form onSubmit={passwordChange.onSubmit} className="space-y-4">
          {passwordChange.error && (
            <div className="p-3 bg-red/10 border border-red/20 rounded text-xs text-red">
              {passwordChange.error}
            </div>
          )}

          <Input
            label="Mevcut Şifre"
            type="password"
            value={passwordChange.currentPassword}
            onChange={(e) => passwordChange.setCurrentPassword(e.target.value)}
            required
          />

          <Input
            label="Yeni Şifre"
            type="password"
            value={passwordChange.newPassword}
            onChange={(e) => passwordChange.setNewPassword(e.target.value)}
            helperText="En az 8 karakter; büyük harf, küçük harf ve rakam içermelidir."
            required
          />

          <Input
            label="Yeni Şifre (Tekrar)"
            type="password"
            value={passwordChange.confirmPassword}
            onChange={(e) => passwordChange.setConfirmPassword(e.target.value)}
            error={
              passwordChange.confirmPassword &&
              passwordChange.newPassword !== passwordChange.confirmPassword
                ? 'Şifreler birbiriyle eşleşmiyor'
                : undefined
            }
            required
          />

          <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
            <Button
              type="button"
              variant="outline"
              onClick={passwordChange.close}
            >
              Vazgeç
            </Button>
            <Button
              type="submit"
              loading={passwordChange.isChanging}
              disabled={
                !passwordChange.currentPassword ||
                !passwordChange.newPassword ||
                passwordChange.newPassword !== passwordChange.confirmPassword ||
                passwordChange.isChanging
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
