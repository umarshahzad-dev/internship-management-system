import { FileDown } from 'lucide-react'
import { getStudentInternshipDocumentEndpoint } from '../api/internship-detail'
import type { StudentInternshipDetail } from '../types'

export interface InternshipDocumentAction {
  endpoint: string
  filename: string
}

interface StudentInternshipDocumentActionsProps {
  internship: StudentInternshipDetail
  onDownloadPdf: (endpoint: string, filename: string) => void
  onPreviewDocument: (document: InternshipDocumentAction) => void
}

export function StudentInternshipDocumentActions({
  internship,
  onDownloadPdf,
  onPreviewDocument,
}: StudentInternshipDocumentActionsProps) {
  const isPendingEvaluation =
    internship.status === 'PENDING_EVALUATION' || internship.status === 'EVALUATION'
  const isCompleted = internship.status === 'COMPLETED'

  return (
    <div className="flex flex-wrap items-center gap-2 shrink-0">
      <button
        type="button"
        id="download-basvuru-btn"
        onClick={() => onDownloadPdf(
          getStudentInternshipDocumentEndpoint(internship.id, 'basvuru-formu'),
          'basvuru-formu.pdf',
        )}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 text-xs font-bold text-navy hover:bg-gray-50 transition shadow-sm"
      >
        <FileDown className="h-3.5 w-3.5" />
        Başvuru Formu
      </button>
      <button
        type="button"
        onClick={() => onPreviewDocument({
          endpoint: getStudentInternshipDocumentEndpoint(internship.id, 'basvuru-formu'),
          filename: 'basvuru-formu.pdf',
        })}
        className="inline-flex items-center rounded-xl border border-navy/20 px-2 py-2 text-[11px] font-bold text-navy hover:bg-navy/5"
      >
        Görüntüle
      </button>

      <button
        type="button"
        id="download-zorunlu-staj-btn"
        onClick={() => onDownloadPdf(
          getStudentInternshipDocumentEndpoint(internship.id, 'zorunlu-staj-belgesi'),
          'zorunlu-staj-belgesi.pdf',
        )}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 text-xs font-bold text-navy hover:bg-gray-50 transition shadow-sm"
      >
        <FileDown className="h-3.5 w-3.5" />
        Zorunlu Staj Belgesi
      </button>
      <button
        type="button"
        onClick={() => onPreviewDocument({
          endpoint: getStudentInternshipDocumentEndpoint(internship.id, 'zorunlu-staj-belgesi'),
          filename: 'zorunlu-staj-belgesi.pdf',
        })}
        className="inline-flex items-center rounded-xl border border-navy/20 px-2 py-2 text-[11px] font-bold text-navy hover:bg-navy/5"
      >
        Görüntüle
      </button>

      {(isPendingEvaluation || isCompleted) && (
        <>
          <button
            type="button"
            id="download-staj-defteri-btn"
            onClick={() => onDownloadPdf(
              getStudentInternshipDocumentEndpoint(internship.id, 'staj-defteri'),
              'staj-defteri.pdf',
            )}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-300 bg-emerald-50 text-xs font-bold text-emerald-900 hover:bg-emerald-100 transition shadow-sm"
          >
            <FileDown className="h-3.5 w-3.5 text-emerald-700" />
            Staj Defteri PDF
          </button>
          <button
            type="button"
            onClick={() => onPreviewDocument({
              endpoint: getStudentInternshipDocumentEndpoint(internship.id, 'staj-defteri'),
              filename: 'staj-defteri.pdf',
            })}
            className="inline-flex items-center rounded-xl border border-emerald-300 px-2 py-2 text-[11px] font-bold text-emerald-900 hover:bg-emerald-100"
          >
            Görüntüle
          </button>
        </>
      )}

      {isCompleted && (
        <>
          <button
            type="button"
            id="download-sicil-fisi-btn"
            onClick={() => onDownloadPdf(
              getStudentInternshipDocumentEndpoint(internship.id, 'sicil-fisi'),
              'sicil-fisi.pdf',
            )}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-300 bg-blue-50 text-xs font-bold text-blue-900 hover:bg-blue-100 transition shadow-sm"
          >
            <FileDown className="h-3.5 w-3.5 text-blue-700" />
            Sicil Fişi PDF
          </button>
          <button
            type="button"
            onClick={() => onPreviewDocument({
              endpoint: getStudentInternshipDocumentEndpoint(internship.id, 'sicil-fisi'),
              filename: 'sicil-fisi.pdf',
            })}
            className="inline-flex items-center rounded-xl border border-blue-300 px-2 py-2 text-[11px] font-bold text-blue-900 hover:bg-blue-100"
          >
            Görüntüle
          </button>
        </>
      )}
    </div>
  )
}
