import { Badge, Panel } from '../../../components/ui'
import type { AdminDashboardSummary } from '../api'

interface AdminDashboardStatusDistributionProps {
  items: AdminDashboardSummary['statusDistribution']
  maxCount: number
  activePipelinePercentage: number
  totalFiles: number
}

type StatusTone = 'success' | 'danger' | 'warning' | 'info'

function getStatusTone(status: string): StatusTone {
  if (['GRADED', 'COMPLETED'].includes(status)) return 'success'
  if (status === 'APPROVED_PENDING_SGK' || status === 'REJECTED' || status === 'WITHDRAWN') return 'danger'
  if (['PENDING_EMPLOYER', 'PENDING_COMMISSION', 'PENDING_EVALUATION', 'REVISION', 'REVISION_REQUESTED'].includes(status)) {
    return 'warning'
  }

  return 'info'
}

function getStatusBarColor(tone: StatusTone): string {
  switch (tone) {
    case 'danger':
      return 'bg-red'
    case 'success':
      return 'bg-emerald-500'
    case 'warning':
      return 'bg-gold'
    case 'info':
      return 'bg-navy'
  }
}

export function AdminDashboardStatusDistribution({
  items,
  maxCount,
  activePipelinePercentage,
  totalFiles,
}: AdminDashboardStatusDistributionProps) {
  return (
    <Panel
      title="Durum Dağılımı"
      description="Sistemdeki tüm süreçlerin anlık aşamaları."
      actions={<Badge variant="info">{items.length} AŞAMA</Badge>}
    >
      <div className="space-y-3">
        {items.map((item, index) => {
          const tone = getStatusTone(item.status)
          const barColor = getStatusBarColor(tone)

          return (
            <div
              key={item.status}
              className={`rounded px-2 py-1.5 ${item.status === 'APPROVED_PENDING_SGK' ? 'bg-red/5' : ['GRADED', 'COMPLETED'].includes(item.status) ? 'bg-emerald-50' : ''}`}
            >
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="w-5 text-xs font-bold text-gray-400">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="truncate font-medium text-gray-700">
                    {item.label}
                  </span>
                </span>
                <strong className="tabular-nums text-navy">{item.count}</strong>
              </div>
              <div className="mt-1 h-1 rounded bg-gray-100">
                <div
                  className={`h-1 rounded ${barColor}`}
                  style={{ width: `${Math.round((item.count / maxCount) * 100)}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>
      <div className="mt-4 flex flex-wrap justify-between border-t border-gray-200 pt-3 text-xs text-gray-500">
        <span>
          Aktif Pipeline Yükü:{' '}
          <strong className="text-navy">%{activePipelinePercentage}</strong>
        </span>
        <span>
          Net Dosya:{' '}
          <strong className="text-navy">
            {totalFiles.toLocaleString('tr-TR')} Adet
          </strong>
        </span>
      </div>
    </Panel>
  )
}
