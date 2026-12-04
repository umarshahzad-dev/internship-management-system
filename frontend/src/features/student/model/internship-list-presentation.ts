export interface InternshipListStatusPresentation {
  badgeClassName: string
  resultLabel: string
  resultClassName: string
}

const STATUS_BADGE_CLASS_NAMES: Record<string, string> = {
  COMPLETED: 'bg-emerald-100 text-emerald-800',
  REJECTED: 'bg-rose-100 text-rose-800',
  ONGOING: 'bg-blue-100 text-blue-800',
  REVISION_REQUESTED: 'bg-amber-100 text-amber-800',
  WITHDRAWN: 'bg-gray-100 text-gray-600',
}

export function getInternshipListStatusPresentation(
  status: string,
): InternshipListStatusPresentation {
  if (status === 'COMPLETED') {
    return {
      badgeClassName: STATUS_BADGE_CLASS_NAMES.COMPLETED,
      resultLabel: 'BAŞARILI (PASS)',
      resultClassName: 'font-bold text-emerald-700',
    }
  }

  if (status === 'REJECTED') {
    return {
      badgeClassName: STATUS_BADGE_CLASS_NAMES.REJECTED,
      resultLabel: 'BAŞARISIZ (FAIL)',
      resultClassName: 'font-bold text-rose-700',
    }
  }

  if (status === 'WITHDRAWN') {
    return {
      badgeClassName: STATUS_BADGE_CLASS_NAMES.WITHDRAWN,
      resultLabel: 'Geri Çekildi',
      resultClassName: 'font-medium text-gray-500',
    }
  }

  return {
    badgeClassName: STATUS_BADGE_CLASS_NAMES[status] ?? 'bg-gray-100 text-gray-700',
    resultLabel: 'Devam Ediyor',
    resultClassName: 'text-gray-400',
  }
}
