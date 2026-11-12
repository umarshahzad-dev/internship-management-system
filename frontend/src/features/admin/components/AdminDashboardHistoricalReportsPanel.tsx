import { Archive, Download } from 'lucide-react'
import { Badge, Button, ErrorState, LoadingState, Panel } from '../../../components/ui'
import type { HistoricalTerm } from '../api'

interface AdminDashboardHistoricalReportsPanelProps {
  terms: HistoricalTerm[] | undefined
  isLoading: boolean
  isError: boolean
  onRetry: () => void
  onDownload: (term: HistoricalTerm) => void
}

export function AdminDashboardHistoricalReportsPanel({
  terms,
  isLoading,
  isError,
  onRetry,
  onDownload,
}: AdminDashboardHistoricalReportsPanelProps) {
  const archivedTerms = terms ?? []

  return (
    <Panel
      className="mt-4"
      title="Geçmiş Dönem Raporları"
      description="Önceki akademik dönemlere ait konsolide staj ve başvuru kayıtları."
      actions={<Badge variant="neutral">Arşiv Doğrulama Anahtarı: SHA-256</Badge>}
    >
      {isLoading ? (
        <LoadingState label="Arşiv yükleniyor" />
      ) : isError ? (
        <ErrorState
          title="Arşiv alınamadı"
          message="Geçmiş dönem kayıtları kullanılamıyor."
          onRetry={onRetry}
        />
      ) : (
        <>
          <div className="max-h-72 overflow-y-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-white text-[11px] uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="py-2">DÖNEM ADI</th>
                  <th className="py-2 text-right">TOPLAM BAŞVURU</th>
                  <th className="py-2 text-right">İŞLEM</th>
                </tr>
              </thead>
              <tbody>
                {archivedTerms.slice(0, 5).map((term) => (
                  <tr key={term.id} className="border-t border-gray-100">
                    <td className="py-3">
                      <span className="inline-flex items-center gap-2 font-medium text-gray-700">
                        <Archive className="h-4 w-4 text-gray-400" aria-hidden="true" />
                        {term.name}
                      </span>
                      <Badge className="ml-2" variant="neutral">Arşivlendi</Badge>
                    </td>
                    <td className="py-3 text-right font-bold tabular-nums text-navy">
                      {term.totalApplications.toLocaleString('tr-TR')}
                    </td>
                    <td className="py-3 text-right">
                      <Button
                        variant="outline"
                        className="px-3"
                        onClick={() => onDownload(term)}
                      >
                        <Download className="h-4 w-4" aria-hidden="true" />
                        İndir
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap justify-between gap-2 border-t border-gray-200 pt-3 text-xs text-gray-500">
            <span>Tüm arşiv verileri KTÜN Bilgi İşlem Daire Başkanlığı sunucularında mühürlü saklanmaktadır.</span>
            <span>Toplam Kayıt: {archivedTerms.length} Akademik Yarıyıl</span>
          </div>
        </>
      )}
    </Panel>
  )
}
