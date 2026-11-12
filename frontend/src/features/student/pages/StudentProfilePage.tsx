import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { normalizeApiError } from '../../../lib/api'
import { useToast } from '../../../components/ui'
import { StudentInstitutionalIdentity } from '../components/StudentInstitutionalIdentity'
import { StudentPasswordResetModal } from '../components/StudentPasswordResetModal'
import { StudentContactDetailsForm } from '../components/StudentContactDetailsForm'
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

      <StudentInstitutionalIdentity profile={profile} departmentName={departmentName} />

      <StudentContactDetailsForm
        phone={phone}
        address={address}
        saving={saving}
        onPhoneChange={setPhone}
        onAddressChange={setAddress}
        onSubmit={handleSave}
      />

      {isPasswordModalOpen && (
        <StudentPasswordResetModal
          email={profile?.email}
          resetting={resettingPassword}
          success={resetSuccess}
          error={resetError}
          onClose={() => setIsPasswordModalOpen(false)}
          onSend={handlePasswordReset}
        />
      )}
    </div>
  )
}
