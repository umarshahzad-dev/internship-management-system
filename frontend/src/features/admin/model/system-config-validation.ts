interface SystemConfigValueSource {
  key: string
  value?: string
  effectiveValue?: string
}

export function validateSystemConfigValue(
  key: string,
  value: string,
  configs: SystemConfigValueSource[],
): string {
  if (key === 'ACADEMIC_YEAR' && !/^\d{4}-\d{4}$/.test(value)) {
    return 'YYYY-YYYY formatı gerekli'
  }

  if (key === 'ACTIVE_SEMESTER' && !['GÜZ', 'BAHAR', 'YAZ'].includes(value)) {
    return 'GÜZ, BAHAR veya YAZ girin'
  }

  if (
    ['MIN_INTERNSHIP_DAYS', 'MAX_INTERNSHIP_DAYS'].includes(key) &&
    (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > 365)
  ) {
    return '1-365 arasında sayı girin'
  }

  const minimumConfig = configs.find((config) => config.key === 'MIN_INTERNSHIP_DAYS')
  const maximumConfig = configs.find((config) => config.key === 'MAX_INTERNSHIP_DAYS')
  const minimum = Number(minimumConfig?.effectiveValue ?? minimumConfig?.value)
  const maximum = Number(maximumConfig?.effectiveValue ?? maximumConfig?.value)

  if (key === 'MAX_INTERNSHIP_DAYS' && Number(value) < minimum) {
    return 'Maksimum gün, minimum günden küçük olamaz'
  }

  if (key === 'MIN_INTERNSHIP_DAYS' && maximum && Number(value) > maximum) {
    return 'Minimum gün, maksimum günü aşamaz'
  }

  return ''
}
