import { Download, FileSignature, FileText, Info } from 'lucide-react'
import { Button, Modal } from '../../../components/ui'
import type { AcademicArchiveItem } from '../api'

interface AcademicArchiveDetailModalProps {
  item: AcademicArchiveItem | null
  onClose: () => void
  onDownloadDocument: (url: string, filename: string) => void
}

export function AcademicArchiveDetailModal({
  item,
  onClose,
  onDownloadDocument,
}: AcademicArchiveDetailModalProps) {
  return (
    <Modal
      open={Boolean(item)}
      onClose={onClose}
      title="Arşivlenmiş Staj Kayıt Detayı"
    >
      {item && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-gray-50 p-3 border border-gray-200/70">
            <div>
              <span className="text-gray-400 block text-[10px] uppercase font-bold">Öğrenci</span>
              <span className="font-semibold text-navy text-sm">{item.studentName}</span>
              <span className="text-gray-500 block">{item.studentNumber || '—'}</span>
            </div>
            <div>
              <span className="text-gray-400 block text-[10px] uppercase font-bold">Kurum</span>
              <span className="font-semibold text-gray-800">{item.companyName}</span>
            </div>
            <div>
              <span className="text-gray-400 block text-[10px] uppercase font-bold">Tarihler</span>
              <span className="text-gray-700 font-medium">
                {item.startDate} — {item.endDate}
              </span>
            </div>
            <div>
              <span className="text-gray-400 block text-[10px] uppercase font-bold">Sonuç</span>
              {item.result === 'PASS' ? (
                <span className="font-bold text-emerald-700">BAŞARILI (GEÇTİ)</span>
              ) : (
                <span className="font-bold text-rose-700">BAŞARISIZ (KALDI)</span>
              )}
            </div>
          </div>

          {item.academicNote && (
            <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3">
              <div className="flex items-center gap-1.5 font-semibold text-amber-900 mb-1">
                <Info className="h-3.5 w-3.5" />
                Komisyon Değerlendirme Notu
              </div>
              <p className="text-gray-700">{item.academicNote}</p>
            </div>
          )}

          <div className="space-y-2 pt-2 border-t border-gray-100">
            <span className="font-bold text-gray-700 block">Arşiv Belgeleri</span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <Button
                variant="outline"
                onClick={() =>
                  void onDownloadDocument(
                    `/internships/${item.id}/staj-defteri`,
                    `staj-defteri-${item.studentNumber || 'ogrenci'}.pdf`,
                  )
                }
                className="w-full flex items-center justify-center gap-1.5 text-xs"
              >
                <FileText className="h-3.5 w-3.5 text-navy" />
                <span>Staj Defteri PDF</span>
              </Button>

              <Button
                variant="outline"
                onClick={() =>
                  void onDownloadDocument(
                    `/internships/${item.id}/sicil-fisi`,
                    `sicil-fisi-${item.studentNumber || 'ogrenci'}.pdf`,
                  )
                }
                className="w-full flex items-center justify-center gap-1.5 text-xs text-purple-800 border-purple-200 bg-purple-50/50"
              >
                <FileSignature className="h-3.5 w-3.5 text-purple-700" />
                <span>Sicil Fişi PDF</span>
              </Button>

              <Button
                variant="secondary"
                onClick={() =>
                  void onDownloadDocument(
                    `/academic/archive/${item.id}/export-zip`,
                    `staj-arsiv-${item.studentNumber || 'ogrenci'}.zip`,
                  )
                }
                className="w-full flex items-center justify-center gap-1.5 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Tümünü ZIP İndir</span>
              </Button>
            </div>
          </div>

          <div className="pt-3 flex justify-end">
            <Button variant="outline" onClick={onClose}>
              Kapat
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}
