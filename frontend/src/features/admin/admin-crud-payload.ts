import type { AdminCrudDomain, AdminCrudRow } from './crud-config'

export function buildAdminCrudPayload(domain: AdminCrudDomain, form: AdminCrudRow): AdminCrudRow {
  const cleaned = Object.fromEntries(
    Object.entries(form).filter(([, value]) => !(typeof value === 'string' && !value.trim())),
  )

  if (domain !== 'document-types') return cleaned

  return {
    ...cleaned,
    allowedFileTypes:
      typeof cleaned.allowedFileTypes === 'string'
        ? String(cleaned.allowedFileTypes)
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean)
        : cleaned.allowedFileTypes,
    maxFileSize: cleaned.maxFileSize ? Number(cleaned.maxFileSize) : undefined,
  }
}
