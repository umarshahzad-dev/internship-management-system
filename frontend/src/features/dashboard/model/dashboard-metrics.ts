import type { UserRole } from '../../auth/auth.types'
import type { InternshipListItem } from '../../internships/internship.types'

export type DashboardMetricIcon = 'briefcase' | 'activity' | 'complete' | 'clock' | 'document'

export interface DashboardMetric {
  label: string
  value: number
  icon: DashboardMetricIcon
}

export function getDashboardMetrics(role: UserRole, internships: InternshipListItem[]): DashboardMetric[] {
  const countByStatus = (statuses: string[]) =>
    internships.filter((internship) => statuses.includes(internship.status)).length

  if (role === 'STUDENT') {
    return [
      { label: 'Toplam staj', value: internships.length, icon: 'briefcase' },
      { label: 'Aktif süreç', value: countByStatus(['ONGOING', 'EVALUATION']), icon: 'activity' },
      { label: 'Tamamlanan', value: countByStatus(['COMPLETED', 'GRADED']), icon: 'complete' },
    ]
  }

  if (role === 'ADMIN') {
    return [
      { label: 'Toplam başvuru', value: internships.length, icon: 'briefcase' },
      {
        label: 'Onay bekleyen',
        value: countByStatus(['PENDING_EMPLOYER', 'PENDING_COMMISSION', 'SUBMITTED']),
        icon: 'clock',
      },
      { label: 'Tamamlanan', value: countByStatus(['COMPLETED']), icon: 'complete' },
    ]
  }

  return [
    { label: 'Bölüm başvuruları', value: internships.length, icon: 'briefcase' },
    {
      label: 'İşlem bekleyen',
      value: countByStatus([
        'PENDING_EMPLOYER',
        'PENDING_COMMISSION',
        'APPROVED_PENDING_SGK',
        'EVALUATION',
        'SUBMITTED',
      ]),
      icon: 'clock',
    },
    {
      label: 'Belge kontrolü',
      value: countByStatus(['APPROVED', 'APPROVED_PENDING_SGK', 'ONGOING']),
      icon: 'document',
    },
  ]
}
