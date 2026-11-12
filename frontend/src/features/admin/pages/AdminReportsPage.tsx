import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Download,
  FolderOpen,
  Clock,
  CheckCircle2,
  Archive,
} from 'lucide-react'
import { Button, ErrorState, LoadingState, PageHeader, Panel, Badge } from '../../../components/ui'
import { DocumentTitle } from '../../../routes/pages'
import { downloadBlob } from '../../../lib/download-blob'
import { AdminReportExportConsole, type AdminReportFormat, type AdminReportExportType } from '../components/AdminReportExportConsole'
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

      {/* Summary KPI Cards */}
      <Panel title="Canlı Özet İstatistikler">
        {summaryQuery.isLoading ? (
          <LoadingState label="Rapor özeti yükleniyor..." />
        ) : summaryQuery.isError || !summaryQuery.data ? (
          <ErrorState
            title="Rapor özeti alınamadı"
            message="Rapor verileri yüklenirken bir hata oluştu."
            onRetry={() => void summaryQuery.refetch()}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-blue-50 p-2.5 text-navy">
                  <FolderOpen className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Toplam Başvuru</p>
                  <p className="text-3xl font-bold text-navy mt-0.5">{summaryQuery.data.totalApplications}</p>
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-amber-50 p-2.5 text-amber-600">
                  <Clock className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Bekleyen Başvuru</p>
                  <p className="text-3xl font-bold text-amber-600 mt-0.5">{summaryQuery.data.pendingApplications}</p>
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-600">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Tamamlanan Başvuru</p>
                  <p className="text-3xl font-bold text-emerald-600 mt-0.5">{summaryQuery.data.completedApplications}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </Panel>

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
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 text-[11px] uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="py-2.5">DÖNEM ADI</th>
                  <th className="py-2.5 text-right">TOPLAM BAŞVURU</th>
                  <th className="py-2.5 text-right">ARŞİV TARİHİ</th>
                  <th className="py-2.5 text-right">İŞLEM</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(historyQuery.data ?? []).map((term) => (
                  <tr key={term.id} className="hover:bg-gray-50/50">
                    <td className="py-3 font-medium text-gray-800 flex items-center gap-2">
                      <Archive className="h-4 w-4 text-gray-400" />
                      {term.name}
                    </td>
                    <td className="py-3 text-right tabular-nums font-bold text-navy">
                      {term.totalApplications}
                    </td>
                    <td className="py-3 text-right text-xs text-gray-500">
                      {new Date(term.archivedAt).toLocaleDateString('tr-TR')}
                    </td>
                    <td className="py-3 text-right">
                      <Button
                        variant="outline"
                        className="text-xs px-3 py-1.5"
                        onClick={() => handleDownloadHistorical(term.id, term.name)}
                      >
                        <Download className="mr-1.5 h-3.5 w-3.5" />
                        Excel İndir
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  )
}
