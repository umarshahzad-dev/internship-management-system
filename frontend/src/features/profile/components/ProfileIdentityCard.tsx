import { Building, Mail, Shield } from 'lucide-react'
import { Panel } from '../../../components/ui'
import { ProfilePhotoUpload } from './ProfilePhotoUpload'

interface ProfileIdentityCardProps {
  firstName: string
  lastName: string
  roleLabel: string
  departmentName: string | null
  email: string
  profilePhotoPath: string | null
}

export function ProfileIdentityCard({
  firstName,
  lastName,
  roleLabel,
  departmentName,
  email,
  profilePhotoPath,
}: ProfileIdentityCardProps) {
  return (
    <Panel title="Kurumsal Kimlik" className="lg:col-span-1">
      <div className="flex flex-col items-center text-center p-4">
        <div className="mb-4">
          <ProfilePhotoUpload
            currentPhotoPath={profilePhotoPath}
            initials={`${firstName?.[0] || ''}${lastName?.[0] || ''}`}
            size="md"
          />
        </div>
        <h3 className="text-lg font-bold text-gray-900">
          {firstName} {lastName}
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
              {email}
            </p>
          </div>
        </div>
      </div>
    </Panel>
  )
}
