import {
  StudentInternshipDocumentActions,
  type InternshipDocumentAction,
} from './StudentInternshipDocumentActions'
import type { StudentInternshipDetail } from '../types'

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

        <StudentInternshipDocumentActions
          internship={internship}
          onDownloadPdf={onDownloadPdf}
          onPreviewDocument={onPreviewDocument}
        />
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
