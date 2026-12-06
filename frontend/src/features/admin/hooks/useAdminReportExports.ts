import { useState } from 'react'
import { downloadBlob } from '../../../lib/download-blob'
import {
  downloadHistoricalReport,
  exportAdminReport,
} from '../api'
import {
  buildAdminReportExportOptions,
  type AdminReportExportType,
  type AdminReportFormat,
} from '../model/report-export'

export function useAdminReportExports() {
  const [exportType, setExportType] = useState<AdminReportExportType>('all')
  const [format, setFormat] = useState<AdminReportFormat>('xlsx')
  const [departmentId, setDepartmentId] = useState('')
  const [status, setStatus] = useState('')
  const [userRole, setUserRole] = useState('')
  const [isExporting, setIsExporting] = useState(false)

  const handleExport = async () => {
    setIsExporting(true)
    try {
      const { activeFormat, params } = buildAdminReportExportOptions({
        exportType,
        format,
        departmentId,
        status,
        userRole,
      })

      const data = await exportAdminReport(params)
      const timestamp = new Date().toISOString().slice(0, 10)
      const extension = activeFormat === 'xlsx' ? 'xlsx' : 'csv'
      const filename = `KTUN_IMAS_${exportType.toUpperCase()}_Rapor_${timestamp}.${extension}`
      downloadBlob(data, filename)
    } catch (error) {
      console.error('Export failed', error)
    } finally {
      setIsExporting(false)
    }
  }

  const handleDownloadHistorical = async (termId: string, name: string) => {
    try {
      const data = await downloadHistoricalReport(termId)
      downloadBlob(data, `KTUN_IMAS_Rapor_Arsiv_${name.replace(/\s+/g, '-')}.xlsx`)
    } catch (error) {
      console.error('Historical report download failed', error)
    }
  }

  return {
    exportType,
    setExportType,
    format,
    setFormat,
    departmentId,
    setDepartmentId,
    status,
    setStatus,
    userRole,
    setUserRole,
    isExporting,
    handleExport,
    handleDownloadHistorical,
  }
}
