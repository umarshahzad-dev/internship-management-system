import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { normalizeApiError } from '../../../lib/api'
import { useToast } from '../../../components/ui'
import { ProfilePhotoUpload } from '../../profile/components/ProfilePhotoUpload'
import type { StudentProfileData } from '../types'
import { requestPasswordReset } from '../../auth/auth.service'
import { fetchStudentProfile, updateStudentProfile } from '../api/profile'

export const StudentProfilePage: React.FC = () => {
  const { addToast } = useToast()
  const [saving, setSaving] = useState(false)
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  // Password Modal
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false)
  const [resettingPassword, setResettingPassword] = useState(false)
  const [resetSuccess, setResetSuccess] = useState(false)
  const [resetError, setResetError] = useState<string | null>(null)

  const {
    data: profile,
    isLoading: loading,
    refetch,
  } = useQuery<StudentProfileData>({
    queryKey: ['student', 'profile'],
    queryFn: async () => {
      const data = await fetchStudentProfile()
      setPhone(data.phone || '')
      setAddress(data.address || '')
      return data
    },
  })

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setToast(null)
    try {
      const data = await updateStudentProfile({
        phone: phone.trim() || null,
        address: address.trim() || null,
      })
      await refetch()
      setPhone(data.phone || '')
      setAddress(data.address || '')
      setToast({ type: 'success', message: 'Profil bilgileriniz başarıyla güncellendi.' })
      addToast({ variant: 'success', title: 'Başarılı', message: 'Profil bilgileriniz başarıyla güncellendi.' })
    } catch (err) {
      const norm = normalizeApiError(err)
      setToast({ type: 'error', message: norm.message })
      addToast({ variant: 'error', title: 'Hata', message: norm.message })
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordReset = async () => {
    if (!profile?.email) return
    setResettingPassword(true)
    setResetError(null)
    try {
      await requestPasswordReset(profile.email)
      setResetSuccess(true)
      addToast({ variant: 'success', title: 'Başarılı', message: 'Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.' })
    } catch (err) {
      const norm = normalizeApiError(err)
      const msg = norm.message || 'Şifre sıfırlama isteği gönderilemedi. Lütfen daha sonra tekrar deneyiniz.'
      setResetError(msg)
      addToast({ variant: 'error', title: 'Hata', message: msg })
    } finally {
      setResettingPassword(false)
    }
  }

  const departmentName = typeof profile?.department === 'string'
    ? profile.department
    : profile?.department?.name || 'Belirtilmedi'

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Öğrenci Profili</h1>
          <p className="text-sm text-slate-500 mt-1">
            Kurumsal kimlik ve iletişim bilgilerinizi bu sayfadan yönetebilirsiniz.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setIsPasswordModalOpen(true)
            setResetSuccess(false)
            setResetError(null)
          }}
          className="inline-flex items-center px-4 py-2 border border-slate-300 shadow-sm text-sm font-medium rounded-lg text-slate-700 bg-white hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-colors"
        >
          <svg className="w-4 h-4 mr-2 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
          </svg>
          Şifre Değiştir
        </button>
      </div>

      {toast && (
        <div
          role="status"
          className={`p-4 rounded-xl border flex items-center justify-between ${
            toast.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === 'success' ? (
              <svg className="w-5 h-5 text-emerald-600 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg className="w-5 h-5 text-rose-600 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            )}
            <span className="text-sm font-medium">{toast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-slate-600"
          >
            <span className="sr-only">Kapat</span>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {/* Institutional Identity (Read-only) */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <ProfilePhotoUpload
              currentPhotoPath={profile?.profilePhotoPath}
              initials={profile?.firstName?.[0] || 'Ö'}
              size="sm"
            />
            <div>
              <h2 className="text-base font-semibold text-slate-900">Kurumsal Kimlik Bilgileri</h2>
              <p className="text-xs text-slate-500">Bu bilgiler üniversite öğrenci işleri kayıtlarından alınır ve değiştirilemez.</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
            <svg className="w-3 h-3 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            Korumalı Veri
          </span>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
              Ad Soyad
            </label>
            <input
              type="text"
              readOnly
              disabled
              value={profile?.fullName || `${profile?.firstName || ''} ${profile?.lastName || ''}`}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-sm font-medium cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
              Öğrenci Numarası
            </label>
            <input
              type="text"
              readOnly
              disabled
              value={profile?.studentNumber || '-'}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-sm font-medium cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
              Bölüm
            </label>
            <input
              type="text"
              readOnly
              disabled
              value={departmentName}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-sm font-medium cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
              Fakülte
            </label>
            <input
              type="text"
              readOnly
              disabled
              value={profile?.faculty || 'Mühendislik ve Doğa Bilimleri Fakültesi'}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-sm font-medium cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
              Kurumsal E-posta
            </label>
            <input
              type="email"
              readOnly
              disabled
              value={profile?.email || '-'}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-sm font-medium cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
              T.C. Kimlik Numarası
            </label>
            <input
              type="text"
              readOnly
              disabled
              value={profile?.tcKimlik || '-'}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 text-sm font-medium cursor-not-allowed"
            />
          </div>
        </div>
      </div>

      {/* Editable Contact Details */}
      <form onSubmit={handleSave} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">İletişim Bilgileri</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Staj süreçleri ve SGK bildirimleri için telefon ve adres bilgilerinizin güncel olması zorunludur.
          </p>
        </div>

        <div className="p-6 space-y-5">
          <div>
            <label htmlFor="student-phone" className="block text-sm font-medium text-slate-700 mb-1">
              Cep Telefonu <span className="text-rose-500">*</span>
            </label>
            <div className="relative rounded-lg shadow-sm">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
              </div>
              <input
                id="student-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="05XX XXX XX XX"
                className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="student-address" className="block text-sm font-medium text-slate-700 mb-1">
              İkametgah Adresi <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="student-address"
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Mahalle, Cadde/Sokak, Bina No, Daire, İlçe / İl"
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 resize-y"
            />
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="submit"
            id="save-profile-btn"
            aria-label="Değişiklikleri Kaydet"
            disabled={saving}
            style={{ backgroundColor: '#003366', color: '#ffffff' }}
            className="inline-flex items-center px-5 py-2.5 bg-navy hover:bg-[#002b57] disabled:opacity-50 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors focus:ring-2 focus:ring-offset-2 focus:ring-navy"
          >
            {saving ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                </svg>
                Kaydediliyor...
              </>
            ) : (
              'Kaydet'
            )}
          </button>
        </div>
      </form>

      {/* Password Reset Modal */}
      {isPasswordModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <svg className="w-5 h-5 text-navy" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                Şifre Değiştirme
              </h3>
              <button
                type="button"
                onClick={() => setIsPasswordModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 rounded-lg p-1"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {resetSuccess ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-3">
                <div className="flex items-start gap-2 text-emerald-800 text-sm font-medium">
                  <svg className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span>Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.</span>
                </div>
                <p className="text-xs text-emerald-700">
                  Lütfen <strong>{profile?.email}</strong> adresli kurumsal e-postanızın gelen kutusunu kontrol ediniz.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setIsPasswordModalOpen(false)}
                    style={{ backgroundColor: '#059669', color: '#ffffff' }}
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium transition-colors"
                  >
                    Tamam
                  </button>
                </div>
              </div>
            ) : (
              <>
                <p className="text-sm text-slate-600">
                  Güvenliğiniz için şifre değiştirme bağlantısı üniversiteye kayıtlı kurumsal e-posta adresinize (<strong>{profile?.email}</strong>) gönderilecektir.
                </p>

                {resetError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-700">
                    {resetError}
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsPasswordModalOpen(false)}
                    className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="button"
                    id="send-reset-link-btn"
                    onClick={handlePasswordReset}
                    disabled={resettingPassword}
                    style={{ backgroundColor: '#003366', color: '#ffffff' }}
                    className="px-4 py-2 bg-navy hover:bg-[#002b57] disabled:opacity-50 text-white rounded-lg text-sm font-semibold shadow-sm transition-colors focus:ring-2 focus:ring-offset-2 focus:ring-navy"
                  >
                    {resettingPassword ? 'Gönderiliyor...' : 'Sıfırlama Bağlantısı Gönder'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
