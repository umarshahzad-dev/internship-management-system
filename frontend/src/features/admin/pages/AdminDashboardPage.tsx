import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { AlertTriangle, CalendarDays, Download } from 'lucide-react'
import { Badge, Button, ErrorState, LoadingState, PageHeader } from '../../../components/ui'
import { downloadBlob } from '../../../lib/download-blob'
import { useAdminDepartment } from '../../departments/department-context'
import { DocumentTitle } from '../../../routes/pages'
import {
  downloadHistoricalReport,
  downloadCurrentTermReport,
  fetchAdminDashboardSummary,
  fetchHistoricalTerms,
  fetchReportDepartments,
} from '../api'
import type { AdminDashboardSummary, HistoricalTerm } from '../api'
import { AdminDashboardDepartmentDistribution } from '../components/AdminDashboardDepartmentDistribution'
import { AdminDashboardHistoricalReportsPanel } from '../components/AdminDashboardHistoricalReportsPanel'
import { AdminDashboardKpiCards } from '../components/AdminDashboardKpiCards'
import { AdminDashboardStatusDistribution } from '../components/AdminDashboardStatusDistribution'

type LegacySummary = {
  totalInternships?: number
  pendingInternships?: number
  completedInternships?: number
  activeInternships?: number
  byStatus?: Record<string, number>
  byDepartment?: Array<{ departmentId: string; departmentName: string; count: number }>
}

export function AdminDashboardPage() {
  const [params, setParams] = useSearchParams()
  const { departmentId, setDepartmentId } = useAdminDepartment()
  const selectedDepartment = params.get('departmentId') ?? departmentId ?? ''

  const departments = useQuery({
    queryKey: ['admin', 'departments'],
    queryFn: fetchReportDepartments,
  })
  const summary = useQuery<AdminDashboardSummary>({
    queryKey: ['admin', 'dashboard', 'summary', { departmentId: selectedDepartment || undefined }],
    queryFn: () => fetchAdminDashboardSummary(selectedDepartment || undefined),
  })
  const history = useQuery<HistoricalTerm[]>({
    queryKey: ['admin', 'historical-terms'],
    queryFn: fetchHistoricalTerms,
  })

  const termName = summary.data?.term?.name ?? 'Aktif dönem'
  const legacy = summary.data as (AdminDashboardSummary & LegacySummary) | undefined
  const kpis = summary.data?.kpis ?? {
    totalApplications: legacy?.totalInternships ?? 0,
    pendingSgk: legacy?.pendingInternships ?? 0,
    activeInternships: legacy?.activeInternships ?? 0,
    completed: legacy?.completedInternships ?? 0,
    activeCompanies: 0,
    pendingActions: 0,
    rejectedOrRevision: 0,
    activeUsers: 0,
  }
  const statusDistribution =
    summary.data?.statusDistribution ??
    Object.entries(legacy?.byStatus ?? {}).map(([status, count]) => ({ status, label: status, count }))
  const departmentDistribution =
    summary.data?.departmentDistribution ??
    (legacy?.byDepartment ?? []).map((item) => ({
      departmentId: item.departmentId,
      name: item.departmentName,
      total: item.count,
      active: 0,
      completed: 0,
    }))
  const maxStatus = Math.max(1, ...statusDistribution.map((item) => item.count))
  const totalRows = summary.data?.departmentDistributionTotals
  const warnings = summary.data?.warnings ?? []

  const setScope = (value: string) => {
    setDepartmentId(value || null)
    if (value) params.set('departmentId', value)
    else params.delete('departmentId')
    setParams(params)
  }

  async function downloadHistorical(id: string, name: string) {
    const data = await downloadHistoricalReport(id)
    downloadBlob(data, `KTUN_IMAS_Rapor_${name.replaceAll(' ', '-')}.xlsx`)
  }

  return (
    <>
      <DocumentTitle title="Merkezi yönetim paneli" />
      <h2 className="sr-only">Yönetim çalışma alanı</h2>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-4">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <CalendarDays className="h-4 w-4 text-navy" aria-hidden="true" />
          <span>Dönem:</span>
          <Badge variant="info">{termName}</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label
            className="text-xs font-semibold uppercase tracking-wide text-gray-500"
            htmlFor="dashboard-department"
          >
            Bölüm kapsamı:
          </label>
          <select
            id="dashboard-department"
            value={selectedDepartment}
            onChange={(event) => setScope(event.target.value)}
            className="min-h-10 rounded-md border border-gray-300 bg-white px-3 text-sm text-navy focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/20"
          >
            <option value="">Tüm Üniversite</option>
            {(departments.data ?? []).map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
          <Button
            variant="danger"
            onClick={() =>
              void downloadCurrentTermReport(selectedDepartment).then((data) =>
                downloadBlob(data, 'KTUN_IMAS_Rapor.xlsx'),
              )
            }
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Excel Raporu İndir
          </Button>
        </div>
      </div>

      <PageHeader
        title="Merkezi Staj & İşyeri Eğitimi Yönetim Paneli"
        description={`${termName} Yarıyılı Anlık İdari Takip Konsolu (Bölüm ve kurum süreçlerinin canlı görünümü).`}
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="success">● Canlı Veri Akışı</Badge>
            <Badge variant="danger">Protokol: KTUN-STJ-v4.2</Badge>
          </div>
        }
      />

      {summary.isLoading ? (
        <LoadingState label="Yönetim özeti yükleniyor" />
      ) : summary.isError ? (
        <ErrorState
          title="Yönetim özeti alınamadı"
          message="Konsol verileri geçici olarak kullanılamıyor."
          onRetry={() => void summary.refetch()}
        />
      ) : (
        <>
          <AdminDashboardKpiCards kpis={kpis} />
          {warnings.length > 0 ? (
            <div className="mt-4 flex flex-wrap items-center gap-3 border-l-4 border-amber-500 bg-amber-50 px-4 py-3 text-sm text-amber-950">
              <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <strong>{warnings[0]}</strong>
              <Badge variant="warning">YÜKSEK ÖNCELİK</Badge>
              <Badge variant="warning">
                Son İşlem:{' '}
                {summary.data?.lastSyncAt
                  ? new Date(summary.data.lastSyncAt).toLocaleTimeString('tr-TR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : '—'}
              </Badge>
            </div>
          ) : null}
          <div className="mt-4 grid gap-4 xl:grid-cols-2">
            <AdminDashboardStatusDistribution
              items={statusDistribution}
              maxCount={maxStatus}
              activePipelinePercentage={summary.data?.activePipelinePercentage ?? 0}
              totalFiles={summary.data?.totalFiles ?? 0}
            />
            {!selectedDepartment ? (
              <AdminDashboardDepartmentDistribution
                departments={departmentDistribution}
                totals={totalRows}
              />
            ) : null}
          </div>
        </>
      )}

      <AdminDashboardHistoricalReportsPanel
        terms={history.data}
        isLoading={history.isLoading}
        isError={history.isError}
        onRetry={() => void history.refetch()}
        onDownload={(term) => void downloadHistorical(term.id, term.name)}
      />
    </>
  )
}
