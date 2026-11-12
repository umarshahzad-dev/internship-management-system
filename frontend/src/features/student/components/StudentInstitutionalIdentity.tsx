import { ProfilePhotoUpload } from '../../profile/components/ProfilePhotoUpload'
import type { StudentProfileData } from '../types'

interface StudentInstitutionalIdentityProps {
  profile: StudentProfileData | undefined
  departmentName: string
}

export function StudentInstitutionalIdentity({
  profile,
  departmentName,
}: StudentInstitutionalIdentityProps) {
  return (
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
  )
}
