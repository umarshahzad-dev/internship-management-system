import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Badge, ErrorState, LoadingState, PageHeader, Panel } from '../../../components/ui'
import { DocumentTitle } from '../../../routes/pages'
import { downloadBlob } from '../../../lib/download-blob'
import { AdminReportExportConsole, type AdminReportFormat, type AdminReportExportType } from '../components/AdminReportExportConsole'
import { AdminHistoricalReportsTable } from '../components/AdminHistoricalReportsTable'
import { AdminReportSummaryPanel } from '../components/AdminReportSummaryPanel'
import {
  downloadHistoricalReport,
  exportAdminReport,
  fetchHistoricalTerms,
  fetchReportDepartments,
  fetchReportSummary,
} from '../api'

export function AdminReportsPage() {
  const [exportType, setExportType] = useState<AdminReportExportType>('all')
  const [format, setFormat] = useState<AdminReportFormat>('xlsx')
  const [departmentId, setDepartmentId] = useState<string>('')
  const [status, setStatus] = useState<string>('')
  const [userRole, setUserRole] = useState<string>('')
  const [isExporting, setIsExporting] = useState<boolean>(false)

  const summaryQuery = useQuery({
    queryKey: ['admin', 'reports', 'summary'],
    queryFn: fetchReportSummary,
  })

  const departmentsQuery = useQuery({
    queryKey: ['admin', 'departments'],
    queryFn: fetchReportDepartments,
  })

  const historyQuery = useQuery({
    queryKey: ['admin', 'historical-terms'],
    queryFn: fetchHistoricalTerms,
  })

  const handleExport = async () => {
    setIsExporting(true)
    try {
      const activeFormat = exportType === 'all' ? 'xlsx' : format
      const params: Record<string, string> = {
        type: exportType,
        format: activeFormat,
      }
      if (departmentId) params.departmentId = departmentId
      if (status && (exportType === 'all' || exportType === 'internships')) params.status = status
      if (userRole && (exportType === 'all' || exportType === 'users')) params.role = userRole

      const data = await exportAdminReport(params)

      const timestamp = new Date().toISOString().slice(0, 10)
      const ext = activeFormat === 'xlsx' ? 'xlsx' : 'csv'
      const filename = `KTUN_IMAS_${exportType.toUpperCase()}_Rapor_${timestamp}.${ext}`
      downloadBlob(data, filename)
    } catch (err) {
      console.error('Export failed', err)
    } finally {
      setIsExporting(false)
    }
  }

  const handleDownloadHistorical = async (termId: string, name: string) => {
    try {
      const data = await downloadHistoricalReport(termId)
      downloadBlob(data, `KTUN_IMAS_Rapor_Arsiv_${name.replace(/\s+/g, '-')}.xlsx`)
    } catch (err) {
      console.error('Historical report download failed', err)
    }
  }

  return (
    <div className="space-y-6">
      <DocumentTitle title="Staj & Sistem Raporları" />
      <PageHeader
        title="Staj & Sistem Raporları"
        description="Üniversite geneli staj, kullanıcı ve firma istatistikleri ve çok formatlı veri dışa aktarım konsolu."
        backHref="/admin/dashboard"
        backLabel="Panele dön"
      />

      <AdminReportSummaryPanel
        isLoading={summaryQuery.isLoading}
        isError={summaryQuery.isError}
        summary={summaryQuery.data}
        onRetry={() => void summaryQuery.refetch()}
      />

      <Panel
        title="Veri Dışa Aktarma Konsolu"
        description="Filtre kriterlerinize uygun sistem verilerini Excel veya CSV formatında indirin."
      >
        <AdminReportExportConsole
          exportType={exportType}
          format={format}
          departmentId={departmentId}
          status={status}
          userRole={userRole}
          departments={departmentsQuery.data ?? []}
          isExporting={isExporting}
          onExportTypeChange={setExportType}
          onFormatChange={setFormat}
          onDepartmentChange={setDepartmentId}
          onStatusChange={setStatus}
          onUserRoleChange={setUserRole}
          onExport={handleExport}
        />
      </Panel>
      {/* Historical Terms Archives */}
      <Panel
        title="Geçmiş Dönem Arşiv Raporları"
        description="Önceki akademik yarıyıllara ait mühürlü staj ve başvuru kayıtları."
        actions={<Badge variant="neutral">SHA-256 Arşiv</Badge>}
      >
        {historyQuery.isLoading ? (
          <LoadingState label="Arşiv kayıtları yükleniyor..." />
        ) : historyQuery.isError ? (
          <ErrorState
            title="Arşiv alınamadı"
            message="Geçmiş dönem kayıtları yüklenirken bir sorun oluştu."
            onRetry={() => void historyQuery.refetch()}
          />
        ) : (historyQuery.data ?? []).length === 0 ? (
          <p className="text-sm text-gray-500 py-4 text-center">Arşivlenmiş geçmiş dönem kaydı bulunmamaktadır.</p>
        ) : (
          <AdminHistoricalReportsTable
            terms={historyQuery.data ?? []}
            onDownload={(termId, name) => void handleDownloadHistorical(termId, name)}
          />
        )}
      </Panel>
    </div>
  )
}
