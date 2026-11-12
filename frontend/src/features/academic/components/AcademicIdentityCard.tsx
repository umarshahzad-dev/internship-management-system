import { Building, Mail, Shield } from 'lucide-react'
import { Panel } from '../../../components/ui'
import { ProfilePhotoUpload } from '../../profile/components/ProfilePhotoUpload'
import type { AcademicProfileData } from '../api'

export function AcademicIdentityCard({ profile }: { profile: AcademicProfileData }) {
  return (
    <Panel title="Kurumsal Kimlik" className="lg:col-span-1">
      <div className="flex flex-col items-center p-4 text-center">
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
        <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
          <Shield className="h-3.5 w-3.5" />
          Öğretim Elemanı
        </span>

        <div className="mt-6 w-full space-y-3 border-t border-gray-100 pt-4 text-left text-sm">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Fakülte
            </span>
            <p className="mt-0.5 flex items-center gap-2 font-medium text-gray-900">
              <Building className="h-4 w-4 shrink-0 text-gray-400" />
              {profile.facultyName}
            </p>
          </div>
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Birim / Bölüm
            </span>
            <p className="mt-0.5 flex items-center gap-2 font-medium text-navy">
              <Building className="h-4 w-4 shrink-0 text-gray-400" />
              {profile.departmentName ? `${profile.departmentName} / Akademik` : 'Üniversite Geneli / Akademik'}
            </p>
          </div>
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Kurumsal E-posta
            </span>
            <p className="mt-0.5 flex items-center gap-2 break-all font-medium text-gray-900">
              <Mail className="h-4 w-4 shrink-0 text-gray-400" />
              {profile.email}
            </p>
          </div>
          {profile.tcKimlik && (
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                T.C. Kimlik No
              </span>
              <p className="mt-0.5 font-mono text-gray-900">
                {profile.tcKimlik.slice(0, 3)}*****{profile.tcKimlik.slice(-2)}
              </p>
            </div>
          )}
        </div>
      </div>
    </Panel>
  )
}
