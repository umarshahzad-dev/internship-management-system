export function getSgkStatusOptions(currentStatus?: string) {
  const all = [
    { value: 'PENDING', label: 'Bekliyor' },
    { value: 'SUBMITTED', label: 'Gönderildi' },
    { value: 'ACTIVE', label: 'Aktif' },
  ]
  if (currentStatus === 'PENDING') return all.slice(0, 2)
  if (currentStatus === 'SUBMITTED') return all.slice(1)
  if (currentStatus === 'ACTIVE') return [all[2]]
  return all
}

export function resolveSgkRowStatus(row: Record<string, unknown>, overrides: Record<string, string>) {
  return overrides[String(row.id)] ?? String(row.status ?? 'PENDING')
}
