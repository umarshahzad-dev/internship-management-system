import { internshipStatusLabels } from '../internship.types'

type StatusVariant = 'success' | 'warning' | 'danger' | 'info'

interface InternshipListStatusPresentation {
  label: string
  variant: StatusVariant
  includeOngoingDescription: boolean
}

const warningStatuses = [
  'PENDING_EMPLOYER',
  'PENDING_COMMISSION',
  'APPROVED_PENDING_SGK',
  'SUBMITTED',
  'REVISION',
  'REVISION_REQUESTED',
  'REVISION_REQUIRED',
]

export function getInternshipListStatusPresentation(
  status: string,
): InternshipListStatusPresentation {
  let variant: StatusVariant = 'info'

  if (status === 'COMPLETED' || status === 'GRADED') {
    variant = 'success'
  } else if (warningStatuses.includes(status)) {
    variant = 'warning'
  } else if (status === 'REJECTED' || status === 'WITHDRAWN') {
    variant = 'danger'
  }

  return {
    label: internshipStatusLabels[status] ?? status,
    variant,
    includeOngoingDescription: status === 'ONGOING',
  }
}
