import { FileSignature, FileText } from 'lucide-react'

type AcademicEvaluationDocumentActionsProps = {
  internshipId: string
  studentNumber?: string
  isCompleted: boolean
  onDownload: (url: string, filename: string) => void
  onPreview: (document: { url: string; filename: string }) => void
}

export function AcademicEvaluationDocumentActions({
  internshipId,
  studentNumber,
  isCompleted,
  onDownload,
  onPreview,
}: AcademicEvaluationDocumentActionsProps) {
  const logbookUrl = `/internships/${internshipId}/staj-defteri`
  const logbookFilename = `staj-defteri-${studentNumber || 'belge'}.pdf`
  const sicilFisiUrl = `/internships/${internshipId}/sicil-fisi`
  const sicilFisiFilename = `sicil-fisi-${studentNumber || 'belge'}.pdf`

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        id="btn-download-staj-defteri"
        onClick={() => onDownload(logbookUrl, logbookFilename)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:bg-gray-50 shadow-sm transition"
      >
        <FileText className="h-3.5 w-3.5" />
        <span>Staj Defteri PDF</span>
      </button>
      <button
        type="button"
        onClick={() => onPreview({ url: logbookUrl, filename: logbookFilename })}
        className="inline-flex items-center gap-1.5 rounded-lg border border-navy/30 bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:bg-navy/5 shadow-sm transition"
      >
        Görüntüle
      </button>

      {isCompleted ? (
        <>
          <button
            type="button"
            id="btn-download-sicil-fisi"
            onClick={() => onDownload(sicilFisiUrl, sicilFisiFilename)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-purple-300 bg-purple-50 px-3 py-1.5 text-xs font-semibold text-purple-800 hover:bg-purple-100 shadow-sm transition"
          >
            <FileSignature className="h-3.5 w-3.5" />
            <span>Sicil Fişi PDF</span>
          </button>
          <button
            type="button"
            onClick={() => onPreview({ url: sicilFisiUrl, filename: sicilFisiFilename })}
            className="inline-flex items-center gap-1.5 rounded-lg border border-purple-300 bg-purple-50 px-3 py-1.5 text-xs font-semibold text-purple-800 hover:bg-purple-100 shadow-sm transition"
          >
            Görüntüle
          </button>
        </>
      ) : (
        <span title="Staj tamamlanmadan indirilemez">
          <button
            type="button"
            id="btn-download-sicil-fisi-disabled"
            disabled
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-400 cursor-not-allowed shadow-none"
          >
            <FileSignature className="h-3.5 w-3.5" />
            <span>Sicil Fişi PDF</span>
          </button>
        </span>
      )}
    </div>
  )
}
