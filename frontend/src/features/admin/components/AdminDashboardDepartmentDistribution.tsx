import { Link } from 'react-router-dom'
import { Badge, Panel } from '../../../components/ui'
import type { AdminDashboardSummary } from '../api'

interface AdminDashboardDepartmentDistributionProps {
  departments: AdminDashboardSummary['departmentDistribution']
  totals: AdminDashboardSummary['departmentDistributionTotals'] | undefined
}

export function AdminDashboardDepartmentDistribution({
  departments,
  totals,
}: AdminDashboardDepartmentDistributionProps) {
  return (
    <Panel
      title="Bölüm Dağılımı"
      description="Bölümlere göre staj süreçlerinin görünümü."
      actions={<Badge variant="info">Fakülte</Badge>}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-200 text-[11px] uppercase tracking-wide text-gray-500">
            <tr>
              <th className="py-2">BÖLÜM</th>
              <th className="py-2 text-right">TOPLAM</th>
              <th className="py-2 text-right">AKTİF</th>
              <th className="py-2 text-right">TAMAMLANAN</th>
            </tr>
          </thead>
          <tbody>
            {departments.map((item) => (
              <tr key={item.departmentId} className="border-b border-gray-100">
                <td className="py-2 font-medium text-gray-700">{item.name}</td>
                <td className="py-2 text-right tabular-nums">{item.total}</td>
                <td className="py-2 text-right tabular-nums">{item.active}</td>
                <td className="py-2 text-right tabular-nums">{item.completed}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="font-bold text-navy">
            <tr>
              <td className="py-3">Fakülte Toplamı</td>
              <td className="py-3 text-right">{totals?.total ?? 0}</td>
              <td className="py-3 text-right">{totals?.active ?? 0}</td>
              <td className="py-3 text-right">{totals?.completed ?? 0}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="mt-3 text-xs text-gray-500">
        Fakülte Kapsamı: {departments.length} Bölüm Aktif <span className="mx-1">·</span>
        <Link to="/departments" className="font-semibold text-navy underline">
          Bölüm Detay Raporunu Görüntüle →
        </Link>
      </p>
    </Panel>
  )
}
