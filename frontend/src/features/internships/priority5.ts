import type { UserRole } from '../auth/auth.types'

const LOG_READ_STATUSES = new Set(['EVALUATION', 'GRADED', 'COMPLETED'])

export function getDailyLogEditPolicy(role: UserRole, status: string) {
  const canEdit = role === 'STUDENT' && !LOG_READ_STATUSES.has(status)

  return {
    canEdit,
    description: canEdit
      ? 'Staj günlerinizi düzenli olarak kaydedin.'
      : LOG_READ_STATUSES.has(status)
        ? 'Staj tamamlandığı için günlük kayıtlar salt okunurdur.'
        : 'Bu rolde günlük kayıtlar salt okunurdur.',
  }
}

export function canRoleViewDailyLogs(role: UserRole, status: string) {
  return role === 'STUDENT' || (role === 'ACADEMIC' && LOG_READ_STATUSES.has(status))
}

export function canManageEmployerEvaluation(role: UserRole, status: string) {
  return role === 'ACADEMIC' && status === 'EVALUATION'
}
