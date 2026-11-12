export type AdminReportExportType = 'all' | 'internships' | 'users' | 'companies'
export type AdminReportFormat = 'xlsx' | 'csv'

interface AdminReportExportInput {
  exportType: AdminReportExportType
  format: AdminReportFormat
  departmentId: string
  status: string
  userRole: string
}

interface AdminReportExportOptions {
  activeFormat: AdminReportFormat
  params: Record<string, string>
}

export function buildAdminReportExportOptions({
  exportType,
  format,
  departmentId,
  status,
  userRole,
}: AdminReportExportInput): AdminReportExportOptions {
  const activeFormat = exportType === 'all' ? 'xlsx' : format
  const params: Record<string, string> = {
    type: exportType,
    format: activeFormat,
  }

  if (departmentId) params.departmentId = departmentId
  if (status && (exportType === 'all' || exportType === 'internships')) params.status = status
  if (userRole && (exportType === 'all' || exportType === 'users')) params.role = userRole

  return { activeFormat, params }
}
