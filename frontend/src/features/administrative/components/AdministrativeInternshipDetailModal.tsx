import { FileDown } from 'lucide-react'
import { Badge, Button, Modal } from '../../../components/ui'
import { AdministrativeInternshipStatusBadge } from './AdministrativeInternshipStatusBadge'
import type { InternshipArchiveItem } from './AdministrativeInternshipsTable'

interface AdministrativeInternshipDetailModalProps {
  detailRow: InternshipArchiveItem | null
  onClose: () => void
  onDownloadDocument: (id: string, name?: string) => void
}

export function AdministrativeInternshipDetailModal({
  detailRow,
  onClose,
  onDownloadDocument,
}: AdministrativeInternshipDetailModalProps) {
  return (
    <Modal
      open={Boolean(detailRow)}
      title="Staj Detayı (Salt Okunur)"
      onClose={onClose}
      description="Staj sürecine ait kurumsal ve idari kayıt ayrıntıları."
    >
      {detailRow ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
            <div className="rounded border border-gray-100 bg-gray-50 p-2.5">
              <span className="font-semibold text-gray-500 block">
                Öğrenci Adı Soyadı
              </span>
              <span className="font-bold text-navy text-sm">
                {detailRow.studentName || '—'}
              </span>
            </div>
            <div className="rounded border border-gray-100 bg-gray-50 p-2.5">
              <span className="font-semibold text-gray-500 block">
                Öğrenci Numarası
              </span>
              <span className="tabular-nums font-semibold text-navy text-sm">
                {detailRow.studentNumber || '—'}
              </span>
            </div>
            <div className="rounded border border-gray-100 bg-gray-50 p-2.5">
              <span className="font-semibold text-gray-500 block">Staj Kurumu</span>
              <span className="font-semibold text-navy">
                {detailRow.companyName || '—'}
              </span>
            </div>
            <div className="rounded border border-gray-100 bg-gray-50 p-2.5">
              <span className="font-semibold text-gray-500 block">
                Staj Tarihleri
              </span>
              <span className="tabular-nums font-medium text-navy">
                {detailRow.startDate
                  ? `${detailRow.startDate} — ${detailRow.endDate}`
                  : '—'}
              </span>
            </div>
            <div className="rounded border border-gray-100 bg-gray-50 p-2.5">
              <span className="font-semibold text-gray-500 block">
                Firma Vergi No
              </span>
              <span className="tabular-nums text-gray-700">
                {detailRow.taxNumber || '—'}
              </span>
            </div>
            <div className="rounded border border-gray-100 bg-gray-50 p-2.5">
              <span className="font-semibold text-gray-500 block">
                SGK Sicil No
              </span>
              <span className="tabular-nums text-gray-700">
                {detailRow.sgkNumber || '—'}
              </span>
            </div>
            <div className="rounded border border-gray-100 bg-gray-50 p-2.5">
              <span className="font-semibold text-gray-500 block">
                Staj Aşaması
              </span>
              <AdministrativeInternshipStatusBadge
                status={detailRow.internshipStatus}
              />
            </div>
            <div className="rounded border border-gray-100 bg-gray-50 p-2.5">
              <span className="font-semibold text-gray-500 block">
                SGK İşlem Durumu
              </span>
              <Badge variant={detailRow.status === 'ACTIVE' ? 'success' : 'warning'}>
                {detailRow.status === 'ACTIVE' ? 'Aktif Sigortalı' : 'Bekliyor'}
              </Badge>
            </div>
          </div>

          {detailRow.documentPath ? (
            <div className="rounded border border-blue-100 bg-blue-50/70 p-3 flex items-center justify-between text-xs">
              <div>
                <p className="font-semibold text-navy">
                  SGK İşe Giriş Bildirgesi Mevcut
                </p>
                <p className="text-gray-500">
                  Sisteme yüklenmiş onaylı giriş belgesi.
                </p>
              </div>
              <Button
                variant="outline"
                className="text-xs"
                onClick={() =>
                  onDownloadDocument(detailRow.id, detailRow.studentName)
                }
              >
                <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Belgeyi İndir</span>
              </Button>
            </div>
          ) : (
            <p className="text-xs text-gray-500 italic">
              Bu kayıt için henüz SGK belgesi yüklenmemiş.
            </p>
          )}

          <div className="flex justify-end pt-2">
            <Button variant="secondary" onClick={onClose}>
              Kapat
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  )
}
