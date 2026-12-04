import { Badge } from '../../../components/ui'

type StatusPresentation = {
  variant: 'info' | 'success' | 'warning' | 'danger'
  label: string
}

const statusPresentations: Record<string, StatusPresentation> = {
  APPROVED_PENDING_SGK: { variant: 'danger', label: 'SGK Bekleyen' },
  ONGOING: { variant: 'info', label: 'Aktif Staj' },
  ACTIVE: { variant: 'info', label: 'Aktif Staj' },
  PENDING_EVALUATION: { variant: 'warning', label: 'İşveren Değerlendirmesi Bekleyen' },
  EVALUATION: { variant: 'warning', label: 'Değerlendirme' },
  REVISION_REQUESTED: { variant: 'warning', label: 'Düzeltme İstendi' },
  GRADED: { variant: 'success', label: 'Notlandırıldı' },
  COMPLETED: { variant: 'success', label: 'Tamamlandı' },
  REJECTED: { variant: 'danger', label: 'Reddedildi' },
  WITHDRAWN: { variant: 'danger', label: 'Geri Çekildi' },
}

export function AdministrativeInternshipStatusBadge({ status }: { status?: string }) {
  const presentation = status ? statusPresentations[status] : undefined
  const variant = presentation?.variant ?? 'warning'
  const label = presentation?.label ?? (status || '—')

  return <Badge variant={variant}>{label}</Badge>
}
