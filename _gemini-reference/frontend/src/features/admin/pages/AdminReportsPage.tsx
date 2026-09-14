import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Download,
  FolderOpen,
  Clock,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  Archive,
  Building2,
  Users,
  GraduationCap,
} from 'lucide-react'
import { Button, ErrorState, LoadingState, PageHeader, Panel, Badge } from '../../../components/ui'
import { DocumentTitle } from '../../../routes/pages'
import { api, unwrapPaginated } from '../../../lib/api'
import { downloadBlob } from '../../../lib/download-blob'

interface ReportSummary {
  totalApplications: number
  pendingApplications: number
  completedApplications: number
}

interface DepartmentOption {
  id: string
  name: string
}

interface HistoricalTerm {
  id: string
  name: string
  totalApplications: number
  archivedAt: string
}

export function AdminReportsPage() {
  const [exportType, setExportType] = useState<'all' | 'internships' | 'users' | 'companies'>('all')
  const [format, setFormat] = useState<'xlsx' | 'csv'>('xlsx')
  const [departmentId, setDepartmentId] = useState<string>('')
  const [status, setStatus] = useState<string>('')
  const [userRole, setUserRole] = useState<string>('')
  const [isExporting, setIsExporting] = useState<boolean>(false)

  const summaryQuery = useQuery({
    queryKey: ['admin', 'reports', 'summary'],
    queryFn: async () => (await api.get<ReportSummary>('/reports/summary')).data,
  })

  const departmentsQuery = useQuery({
    queryKey: ['admin', 'departments'],
    queryFn: async () => unwrapPaginated((await api.get('/departments')).data) as DepartmentOption[],
  })

  const historyQuery = useQuery({
    queryKey: ['admin', 'historical-terms'],
    queryFn: async () => (await api.get<HistoricalTerm[]>('/admin/historical-terms')).data,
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

      const response = await api.get<Blob>('/reports/export', {
        params,
        responseType: 'blob',
      })

      const timestamp = new Date().toISOString().slice(0, 10)
      const ext = activeFormat === 'xlsx' ? 'xlsx' : 'csv'
      const filename = `KTUN_IMAS_${exportType.toUpperCase()}_Rapor_${timestamp}.${ext}`
      downloadBlob(response.data, filename)
    } catch (err) {
      console.error('Export failed', err)
    } finally {
      setIsExporting(false)
    }
  }

  const handleDownloadHistorical = async (termId: string, name: string) => {
    try {
      const response = await api.get<Blob>(`/admin/reports/historical/${termId}`, {
        responseType: 'blob',
      })
      downloadBlob(response.data, `KTUN_IMAS_Rapor_Arsiv_${name.replace(/\s+/g, '-')}.xlsx`)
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

      {/* Export Console */}
      <Panel
        title="Veri Dışa Aktarma Konsolu"
        description="Filtre kriterlerinize uygun sistem verilerini Excel veya CSV formatında indirin."
      >
        <div className="space-y-6">
          {/* Step 1: Export Scope Selector */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-2">
              Dışa Aktarılacak Kapsam
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <button
                type="button"
                id="export-type-all"
                onClick={() => setExportType('all')}
                className={`p-4 rounded-xl border text-left transition flex items-start gap-3 ${
                  exportType === 'all'
                    ? 'border-navy bg-navy/5 ring-2 ring-navy'
                    : 'border-gray-200 bg-white hover:bg-gray-50'
                }`}
              >
                <FileSpreadsheet className={`h-5 w-5 mt-0.5 shrink-0 ${exportType === 'all' ? 'text-navy' : 'text-gray-400'}`} />
                <div>
                  <div className="text-sm font-bold text-navy">Tüm Veriler</div>
                  <div className="text-xs text-gray-500 mt-0.5">Stajlar, Kullanıcılar ve Firmalar (3 Sayfalı Konsolide Excel)</div>
                </div>
              </button>

              <button
                type="button"
                id="export-type-internships"
                onClick={() => setExportType('internships')}
                className={`p-4 rounded-xl border text-left transition flex items-start gap-3 ${
                  exportType === 'internships'
                    ? 'border-navy bg-navy/5 ring-2 ring-navy'
                    : 'border-gray-200 bg-white hover:bg-gray-50'
                }`}
              >
                <GraduationCap className={`h-5 w-5 mt-0.5 shrink-0 ${exportType === 'internships' ? 'text-navy' : 'text-gray-400'}`} />
                <div>
                  <div className="text-sm font-bold text-navy">Sadece Stajlar</div>
                  <div className="text-xs text-gray-500 mt-0.5">Tüm staj başvuruları, durumları ve akademik notları</div>
                </div>
              </button>

              <button
                type="button"
                id="export-type-users"
                onClick={() => setExportType('users')}
                className={`p-4 rounded-xl border text-left transition flex items-start gap-3 ${
                  exportType === 'users'
                    ? 'border-navy bg-navy/5 ring-2 ring-navy'
                    : 'border-gray-200 bg-white hover:bg-gray-50'
                }`}
              >
                <Users className={`h-5 w-5 mt-0.5 shrink-0 ${exportType === 'users' ? 'text-navy' : 'text-gray-400'}`} />
                <div>
                  <div className="text-sm font-bold text-navy">Sadece Kullanıcılar</div>
                  <div className="text-xs text-gray-500 mt-0.5">Öğrenci, akademisyen ve idari personel listesi</div>
                </div>
              </button>

              <button
                type="button"
                id="export-type-companies"
                onClick={() => setExportType('companies')}
                className={`p-4 rounded-xl border text-left transition flex items-start gap-3 ${
                  exportType === 'companies'
                    ? 'border-navy bg-navy/5 ring-2 ring-navy'
                    : 'border-gray-200 bg-white hover:bg-gray-50'
                }`}
              >
                <Building2 className={`h-5 w-5 mt-0.5 shrink-0 ${exportType === 'companies' ? 'text-navy' : 'text-gray-400'}`} />
                <div>
                  <div className="text-sm font-bold text-navy">Sadece Firmalar</div>
                  <div className="text-xs text-gray-500 mt-0.5">Kayıtlı şirketler, vergi no, SGK no ve iletişim</div>
                </div>
              </button>
            </div>
          </div>

          {/* Step 2: Format & Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl bg-gray-50 border border-gray-200">
            {/* Format Toggle */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">
                Format
              </label>
              <div className="flex rounded-lg border border-gray-300 bg-white p-1">
                <button
                  type="button"
                  id="format-xlsx-btn"
                  onClick={() => setFormat('xlsx')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-md transition flex items-center justify-center gap-1.5 ${
                    format === 'xlsx' || exportType === 'all'
                      ? 'bg-navy text-white shadow-xs'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  Excel (.xlsx)
                </button>
                <button
                  type="button"
                  id="format-csv-btn"
                  disabled={exportType === 'all'}
                  onClick={() => setFormat('csv')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-md transition flex items-center justify-center gap-1.5 ${
                    format === 'csv' && exportType !== 'all'
                      ? 'bg-navy text-white shadow-xs'
                      : exportType === 'all'
                      ? 'text-gray-300 cursor-not-allowed'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                  title={exportType === 'all' ? 'Tüm veriler çok sayfalı olduğu için sadece XLSX formatında indirilebilir' : ''}
                >
                  <FileText className="h-3.5 w-3.5" />
                  CSV (.csv)
                </button>
              </div>
              {exportType === 'all' && (
                <p className="text-[11px] text-gray-400 mt-1">3 sayfa konsolide Excel için zorunlu</p>
              )}
            </div>

            {/* Department Filter */}
            <div>
              <label htmlFor="filter-department" className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">
                Bölüm Filtresi
              </label>
              <select
                id="filter-department"
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-navy focus:border-navy focus:ring-1 focus:ring-navy"
              >
                <option value="">Tüm Üniversite (Tüm Bölümler)</option>
                {(departmentsQuery.data ?? []).map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Internship Status Filter (if all or internships) */}
            <div>
              <label htmlFor="filter-status" className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">
                Staj Durumu
              </label>
              <select
                id="filter-status"
                value={status}
                disabled={exportType === 'users' || exportType === 'companies'}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-navy focus:border-navy focus:ring-1 focus:ring-navy disabled:bg-gray-100 disabled:text-gray-400"
              >
                <option value="">Tüm Durumlar</option>
                <option value="DRAFT">Taslak</option>
                <option value="PENDING_EMPLOYER">İşveren Onayı Bekliyor</option>
                <option value="PENDING_COMMISSION">Komisyon Onayı Bekliyor</option>
                <option value="APPROVED_PENDING_SGK">SGK Bekliyor</option>
                <option value="ONGOING">Devam Ediyor</option>
                <option value="EVALUATION">Değerlendirme</option>
                <option value="COMPLETED">Tamamlandı</option>
                <option value="REVISION_REQUESTED">Revizyon İstendi</option>
                <option value="REJECTED">Reddedildi</option>
              </select>
            </div>

            {/* User Role Filter (if all or users) */}
            <div>
              <label htmlFor="filter-role" className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">
                Kullanıcı Rolü
              </label>
              <select
                id="filter-role"
                value={userRole}
                disabled={exportType === 'internships' || exportType === 'companies'}
                onChange={(e) => setUserRole(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-navy focus:border-navy focus:ring-1 focus:ring-navy disabled:bg-gray-100 disabled:text-gray-400"
              >
                <option value="">Tüm Roller</option>
                <option value="STUDENT">Öğrenci</option>
                <option value="ACADEMIC">Akademik Personel</option>
                <option value="ADMINISTRATIVE">İdari Personel</option>
                <option value="ADMIN">Sistem Yöneticisi</option>
              </select>
            </div>
          </div>

          {/* Export Action Button */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              id="execute-export-btn"
              onClick={handleExport}
              disabled={isExporting}
              className="px-6 py-2.5 bg-navy hover:bg-navy-light text-white rounded-xl text-sm font-bold shadow-sm"
            >
              {isExporting ? (
                <>
                  <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Rapor Hazırlanıyor...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Raporu Oluştur ve İndir
                </>
              )}
            </Button>
          </div>
        </div>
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
