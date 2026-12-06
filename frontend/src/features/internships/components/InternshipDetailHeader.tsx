import { Link } from 'react-router-dom'
import { PageHeader } from '../../../components/ui'
import type { UserRole } from '../../auth'
import type { InternshipStatus } from '../internship.types'

interface InternshipDetailHeaderProps {
  role: UserRole
  internshipId: string | undefined
  companyName: string | undefined
  status: InternshipStatus
}

export function InternshipDetailHeader({
  role,
  internshipId,
  companyName,
  status,
}: InternshipDetailHeaderProps) {
  return (
    <PageHeader
      title={companyName ?? 'Staj detayı'}
      description="Staj başvurusu, belgeler ve günlük kayıtlar."
      backHref="/internships"
      backLabel="Staj listesine dön"
      actions={
        <div className="flex flex-wrap gap-2">
          <Link
            className="rounded-md border border-navy px-3 py-2 text-sm font-semibold text-navy hover:bg-gray-50"
            to={`/internships/${internshipId}/documents`}
          >
            Belgeler
          </Link>
          <Link
            className="rounded-md border border-navy px-3 py-2 text-sm font-semibold text-navy hover:bg-gray-50"
            to={`/internships/${internshipId}/application-form`}
          >
            Başvuru formu
          </Link>
          {['STUDENT', 'ACADEMIC'].includes(role) &&
          ['PENDING_EVALUATION', 'EVALUATION', 'GRADED', 'COMPLETED'].includes(status) ? (
            <Link
              className="rounded-md border border-navy px-3 py-2 text-sm font-semibold text-navy hover:bg-gray-50"
              to={`/internships/${internshipId}/staj-defteri`}
            >
              Staj defteri
            </Link>
          ) : null}
          {role === 'ACADEMIC' &&
          ['EVALUATION', 'GRADED', 'COMPLETED'].includes(status) ? (
            <Link
              className="rounded-md border border-navy px-3 py-2 text-sm font-semibold text-navy hover:bg-gray-50"
              to={`/internships/${internshipId}/sicil-fisi`}
            >
              Sicil fişi
            </Link>
          ) : null}
          {role === 'ACADEMIC' && status === 'EVALUATION' ? (
            <Link
              className="rounded-md bg-red px-3 py-2 text-sm font-semibold text-white hover:bg-red/90"
              to={`/scoring/${internshipId}`}
            >
              Akademik puan
            </Link>
          ) : null}
        </div>
      }
    />
  )
}
