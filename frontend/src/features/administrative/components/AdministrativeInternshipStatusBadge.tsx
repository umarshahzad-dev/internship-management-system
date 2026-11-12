import { Badge } from '../../../components/ui'

export function AdministrativeInternshipStatusBadge({ status }: { status?: string }) {
  const variant: 'info' | 'success' | 'warning' | 'danger' =
    status === 'COMPLETED' || status === 'GRADED'
      ? 'success'
      : status === 'ONGOING' || status === 'ACTIVE'
        ? 'info'
        : status === 'APPROVED_PENDING_SGK'
          ? 'danger'
          : 'warning'

  let label: string
  switch (status) {
    case 'APPROVED_PENDING_SGK':
      label = 'SGK Bekleyen'
      break
    case 'ONGOING':
    case 'ACTIVE':
      label = 'Aktif Staj'
      break
    case 'EVALUATION':
      label = 'Değerlendirme'
      break
    case 'GRADED':
      label = 'Notlandırıldı'
      break
    case 'COMPLETED':
      label = 'Tamamlandı'
      break
    default:
      label = status || '—'
  }

  return <Badge variant={variant}>{label}</Badge>
}
