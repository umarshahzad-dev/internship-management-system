import { SystemConfigData } from '../ports/system-config.repository.port';

export function validateSystemConfigValue(
  key: string,
  value: string,
  configs: SystemConfigData[] = [],
): string | null {
  let isValid = true

  if (key === 'ACADEMIC_YEAR') {
    isValid = /^\d{4}-\d{4}$/.test(value)
  } else if (key === 'ACTIVE_SEMESTER') {
    isValid = ['GÜZ', 'BAHAR', 'YAZ'].includes(value)
  } else if (
    key === 'MIN_INTERNSHIP_DAYS' ||
    key === 'MAX_INTERNSHIP_DAYS'
  ) {
    isValid = /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 365
  }

  if (!isValid) return `${key} değeri geçersiz`

  if (key === 'MAX_INTERNSHIP_DAYS') {
    const minimum = configs.find((config) => config.key === 'MIN_INTERNSHIP_DAYS');
    if (minimum && Number(value) < Number(minimum.value)) {
      return 'MAX_INTERNSHIP_DAYS, MIN_INTERNSHIP_DAYS değerinden küçük olamaz';
    }
  }

  if (key === 'MIN_INTERNSHIP_DAYS') {
    const maximum = configs.find((config) => config.key === 'MAX_INTERNSHIP_DAYS');
    if (maximum && Number(value) > Number(maximum.value)) {
      return 'MIN_INTERNSHIP_DAYS, MAX_INTERNSHIP_DAYS değerini aşamaz';
    }
  }

  return null;
}
