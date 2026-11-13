import { useQuery } from '@tanstack/react-query'
import { Badge, ErrorState, LoadingState, PageHeader, Panel } from '../../../components/ui'
import { DocumentTitle } from '../../../routes/pages'
import { AdminReportExportConsole } from '../components/AdminReportExportConsole'
import { AdminHistoricalReportsTable } from '../components/AdminHistoricalReportsTable'
import { AdminReportSummaryPanel } from '../components/AdminReportSummaryPanel'
import { useAdminReportExports } from '../hooks/useAdminReportExports'
import {
  fetchHistoricalTerms,
  fetchReportDepartments,
  fetchReportSummary,
} from '../api'

export function AdminReportsPage() {
  const {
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
  } = useAdminReportExports()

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
