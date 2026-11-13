import { Upload } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { Badge, ErrorState, LoadingState } from '../../../components/ui'
import { buildDocumentChecklist } from '../../internships/model/documents'

type DocumentChecklistItem = ReturnType<typeof buildDocumentChecklist>[number]

interface RequiredDocumentChecklistProps {
  checklist: DocumentChecklistItem[]
  missingCount: number
  internshipId?: string
  isLoading: boolean
  hasError: boolean
  onRetry: () => void
}

function statusVariant(status: string) {
  if (status === 'ACCEPTED') return 'success' as const
  if (status === 'REJECTED') return 'danger' as const
  return 'warning' as const
}

export function RequiredDocumentChecklist({
  checklist,
  missingCount,
  internshipId,
  isLoading,
  hasError,
  onRetry,
}: RequiredDocumentChecklistProps) {
  if (isLoading) {
    return (
      <div className="mt-4">
        <LoadingState label="Belge durumları yükleniyor" />
      </div>
    )
  }

  if (hasError) {
    return (
      <div className="mt-4">
        <ErrorState
          title="Belge durumu alınamadı"
          message="Belge kontrolü şu anda görüntülenemiyor."
          onRetry={onRetry}
        />
      </div>
    )
  }

  return (
    <>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {checklist.length === 0 ? (
          <p className="text-sm text-gray-500">
            Bu bölüm için zorunlu harici belge türü tanımlanmamış.
          </p>
        ) : (
          checklist.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 border border-gray-200 bg-white px-3 py-3 text-sm"
            >
              <span className="font-medium text-navy">{item.name}</span>
              <Badge variant={statusVariant(item.status)}>
                {item.status} · v{item.versionNumber}
              </Badge>
            </div>
          ))
        )}
      </div>
      {missingCount > 0 ? (
        <div className="mt-4 flex items-start gap-2 border-l-4 border-red bg-red/5 p-3 text-sm text-gray-700">
          <Upload className="mt-0.5 h-4 w-4 shrink-0 text-red" aria-hidden="true" />
          <span>
            Gönderimden önce {missingCount} zorunlu belgeyi kabul edilmek üzere{' '}
            <NavLink
              className="font-semibold text-navy underline"
              to={internshipId ? `/internships/${internshipId}/documents` : '/internships'}
            >
              belge ekranından yükleyin
            </NavLink>
            .
          </span>
        </div>
      ) : (
        <p className="mt-4 text-sm font-semibold text-green-700">
          Zorunlu belgeler kabul edildi; başvurunuz gönderime hazır.
        </p>
      )}
    </>
  )
}
