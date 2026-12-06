import { Badge } from '../../../components/ui'

export function AcademicInternshipStatusBadge({ status }: { status: string | null }) {
  if (!status) return <span className="text-gray-400 text-xs">Staj Kaydı Yok</span>

  switch (status) {
    case 'PENDING_COMMISSION':
      return <Badge variant="warning">Onay Bekliyor</Badge>
    case 'APPROVED_PENDING_SGK':
      return <Badge variant="info">SGK Bekliyor</Badge>
    case 'ONGOING':
      return <Badge variant="success">Staj Devam Ediyor</Badge>
    case 'PENDING_EVALUATION':
    case 'EVALUATION':
      return <Badge variant="info">Değerlendirme Aşamasında</Badge>
    case 'COMPLETED':
      return <Badge variant="success">Tamamlandı</Badge>
    case 'REJECTED':
      return <Badge variant="danger">Reddedildi</Badge>
    case 'REVISION_REQUESTED':
      return <Badge variant="warning">Revizyon İstendi</Badge>
    default:
      return <Badge variant="neutral">{status}</Badge>
  }
}
