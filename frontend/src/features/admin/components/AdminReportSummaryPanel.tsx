import { CheckCircle2, Clock, FolderOpen } from 'lucide-react'
import { ErrorState, LoadingState, Panel } from '../../../components/ui'
import type { ReportSummary } from '../api'

interface AdminReportSummaryPanelProps {
  isLoading: boolean
  isError: boolean
  summary?: ReportSummary
  onRetry: () => void
}

export function AdminReportSummaryPanel({
  isLoading,
  isError,
  summary,
  onRetry,
}: AdminReportSummaryPanelProps) {
  return (
    <Panel title="Canlı Özet İstatistikler">
      {isLoading ? (
        <LoadingState label="Rapor özeti yükleniyor..." />
      ) : isError || !summary ? (
        <ErrorState
          title="Rapor özeti alınamadı"
          message="Rapor verileri yüklenirken bir hata oluştu."
          onRetry={onRetry}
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
                <p className="text-3xl font-bold text-navy mt-0.5">{summary.totalApplications}</p>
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
                <p className="text-3xl font-bold text-amber-600 mt-0.5">{summary.pendingApplications}</p>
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
                <p className="text-3xl font-bold text-emerald-600 mt-0.5">{summary.completedApplications}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </Panel>
  )
}
