import { FileDown } from 'lucide-react'
import { getStudentInternshipDocumentEndpoint } from '../api/internship-detail'
import type { StudentInternshipDetail } from '../types'

interface InternshipDocumentAction {
  endpoint: string
  filename: string
}

interface StudentInternshipDetailHeaderProps {
  internship: StudentInternshipDetail
  onDownloadPdf: (endpoint: string, filename: string) => void
  onPreviewDocument: (document: InternshipDocumentAction) => void
}

export function StudentInternshipDetailHeader({
  internship,
  onDownloadPdf,
  onPreviewDocument,
}: StudentInternshipDetailHeaderProps) {
  const isPendingEvaluation =
    internship.status === 'PENDING_EVALUATION' || internship.status === 'EVALUATION'
  const isCompleted = internship.status === 'COMPLETED'

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-gray-100 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-navy">{internship.company?.name}</h1>
            {internship.company?.isVerified && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                Doğrulanmış
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-1">
            {internship.company?.city} · {internship.company?.industry}
          </p>
        </div>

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
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
        <div>
          <span className="text-gray-400 font-medium">Tarih Aralığı:</span>
          <p className="font-bold text-gray-800 mt-0.5">
            {new Date(internship.startDate).toLocaleDateString('tr-TR')} –{' '}
            {new Date(internship.endDate).toLocaleDateString('tr-TR')}
          </p>
        </div>

        <div>
          <span className="text-gray-400 font-medium">Hesaplanan İş Günü:</span>
          <p className="font-bold text-gray-800 mt-0.5">{internship.totalWorkingDays} Gün</p>
        </div>

        <div>
          <span className="text-gray-400 font-medium">Kurum Yetkilisi:</span>
          <p className="font-bold text-gray-800 mt-0.5">
            {internship.supervisor?.fullName} ({internship.supervisor?.title})
          </p>
        </div>

        <div>
          <span className="text-gray-400 font-medium">Çalışma Şekli:</span>
          <p className="font-bold text-gray-800 mt-0.5">
            {internship.isRemote ? 'Uzaktan / Hibrit' : 'Yüz Yüze'}
          </p>
        </div>
      </div>
    </div>
  )
}
