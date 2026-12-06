interface AdministrativeSgkRow {
  status?: string
  internshipStatus?: string
  endDate?: string
}

export function getAdministrativeDashboardSummary<Row extends AdministrativeSgkRow>(
  rows: Row[],
  now: Date = new Date(),
) {
  const pendingRows = rows.filter(
    (row) => row.status !== 'ACTIVE' || row.internshipStatus === 'APPROVED_PENDING_SGK',
  )
  const activeCount = rows.filter((row) => row.internshipStatus === 'ONGOING').length
  const in14Days = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000)
  const upcomingEndingCount = rows.filter((row) => {
    if (!row.endDate) return false
    const end = new Date(row.endDate)
    return end >= now && end <= in14Days
  }).length

  return {
    pendingRows,
    pendingCount: pendingRows.length,
    activeCount,
    upcomingEndingCount,
  }
}
