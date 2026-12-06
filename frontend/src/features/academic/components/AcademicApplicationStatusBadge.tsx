import { Badge } from '../../../components/ui'

export function AcademicApplicationStatusBadge({ status }: { status: string }) {
  switch (status) {
    case 'PENDING_COMMISSION':
      return <Badge variant="warning">Komisyon Onayı Bekliyor</Badge>
    case 'REVISION_REQUESTED':
    case 'REVISION':
      return <Badge variant="warning">Düzeltme İstendi</Badge>
    case 'APPROVED_PENDING_SGK':
      return <Badge variant="info">SGK Bekliyor</Badge>
    case 'ONGOING':
      return <Badge variant="success">Staj Devam Ediyor</Badge>
    case 'REJECTED':
      return <Badge variant="danger">Reddedildi</Badge>
    case 'COMPLETED':
      return <Badge variant="success">Tamamlandı</Badge>
    default:
      return <Badge variant="neutral">{status}</Badge>
  }
}
