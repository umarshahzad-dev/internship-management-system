import { Download, Eye, FileText } from 'lucide-react'
import { Badge, Button, Panel } from '../../../components/ui'
import type { StudentFileDocument, StudentFileInternship } from '../api/student-file'

const statusLabels: Record<string, string> = {
  DRAFT: 'Taslak',
  PENDING_COMMISSION: 'Komisyon bekliyor',
  APPROVED_PENDING_SGK: 'SGK bekliyor',
  ONGOING: 'Devam ediyor',
  EVALUATION: 'Değerlendirme',
  PENDING_EVALUATION: 'Değerlendirme',
  GRADED: 'Notlandırıldı',
  COMPLETED: 'Tamamlandı',
  REJECTED: 'Reddedildi',
  REVISION_REQUESTED: 'Revizyon',
}

interface StudentFileInternshipCardProps {
  internship: StudentFileInternship
  onPreview: (document: StudentFileDocument) => void
}

export function StudentFileInternshipCard({
  internship,
  onPreview,
}: StudentFileInternshipCardProps) {
  return (
    <Panel
      title={internship.companyName || 'Firma bilgisi yok'}
      description={`${internship.startDate} — ${internship.endDate}`}
      actions={
        <Badge variant="info">
          {statusLabels[internship.status] || internship.status}
        </Badge>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
        <div>
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">
            Durum geçmişi
          </h3>
          <div className="space-y-2">
            {internship.statusHistory.map((entry, index) => (
              <div
                key={`${entry.changedAt}-${index}`}
                className="border-l-2 border-navy/20 pl-3 text-xs"
              >
                <p className="font-semibold text-navy">
                  {statusLabels[entry.toStatus] || entry.toStatus}
                </p>
                <p className="text-gray-500">
                  {new Date(entry.changedAt).toLocaleString('tr-TR')}
                </p>
                {entry.reason ? <p className="text-gray-600">{entry.reason}</p> : null}
              </div>
            ))}
          </div>
          <div className="mt-4 text-xs">
            <span className="font-semibold text-gray-500">SGK: </span>
            {internship.sgkStatus || '—'}
          </div>
        </div>

        <div>
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">
            Belgeler
          </h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {internship.documents.map((document, index) => (
              <div
                key={`${document.id || document.downloadUrl}-${index}`}
                className="flex items-center justify-between gap-2 rounded border border-gray-200 p-2 text-xs"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <FileText className="h-4 w-4 shrink-0 text-navy" />
                  <span className="truncate">{document.name}</span>
                </span>
                <span className="flex shrink-0 gap-1">
                  <Button
                    variant="secondary"
                    className="px-2 py-1 text-[11px]"
                    onClick={() => onPreview(document)}
                  >
                    <Eye className="h-3 w-3" />Görüntüle
                  </Button>
                  <a
                    href={document.downloadUrl}
                    className="inline-flex items-center gap-1 rounded border border-gray-300 px-2 py-1 text-[11px] font-semibold text-navy"
                  >
                    <Download className="h-3 w-3" />İndir
                  </a>
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded border border-gray-200 p-3 text-xs">
              <p className="font-semibold text-gray-500">İşveren değerlendirmesi</p>
              <p className="mt-1">
                {internship.employerEvaluation
                  ? `${internship.employerEvaluation.employerName} · ${internship.employerEvaluation.method}`
                  : '—'}
              </p>
            </div>
            <div className="rounded border border-gray-200 p-3 text-xs">
              <p className="font-semibold text-gray-500">Akademik not</p>
              <p className="mt-1 font-semibold text-navy">
                {internship.finalGrade
                  ? `${internship.finalGrade.result}${internship.finalGrade.finalScore != null ? ` · ${internship.finalGrade.finalScore}` : ''}`
                  : '—'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </Panel>
  )
}
