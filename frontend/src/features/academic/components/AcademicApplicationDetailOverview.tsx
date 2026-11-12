import type { ReactNode } from 'react'
import { Building2, Calendar, Download, FileText, User } from 'lucide-react'
import type { ApplicationDetail } from '../api'

interface AcademicApplicationDetailOverviewProps {
  application: ApplicationDetail
  statusBadge: ReactNode
  onPreviewDocument: (url: string, filename: string) => void
  onDownloadDocument: (url: string, filename: string) => void
}

export function AcademicApplicationDetailOverview({
  application,
  statusBadge,
  onPreviewDocument,
  onDownloadDocument,
}: AcademicApplicationDetailOverviewProps) {
  return (
    <>
      {/* Student & Company info grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-gray-200 p-4 bg-gray-50/50">
          <div className="flex items-center gap-2 font-bold text-navy text-sm border-b pb-2">
            <User className="h-4 w-4 text-navy" />
            <span>Öğrenci Bilgileri</span>
          </div>
          <div className="mt-3 space-y-1.5 text-xs">
            <p><strong className="text-gray-600">Ad Soyad:</strong> {application.student.name}</p>
            <p><strong className="text-gray-600">Öğrenci No:</strong> {application.student.studentNumber}</p>
            <p><strong className="text-gray-600">E-posta:</strong> {application.student.email}</p>
          </div>
        </div>

        <div className="rounded-lg border border-gray-200 p-4 bg-gray-50/50">
          <div className="flex items-center gap-2 font-bold text-navy text-sm border-b pb-2">
            <Building2 className="h-4 w-4 text-navy" />
            <span>İşletme / Kurum Bilgileri</span>
          </div>
          <div className="mt-3 space-y-1.5 text-xs">
            <p><strong className="text-gray-600">Firma Adı:</strong> {application.company.name}</p>
            <p><strong className="text-gray-600">Vergi No:</strong> {application.company.taxNumber}</p>
            <p><strong className="text-gray-600">SGK No:</strong> {application.company.sgkNumber || '—'}</p>
            <p><strong className="text-gray-600">Şehir:</strong> {application.company.city}</p>
            <p><strong className="text-gray-600">İletişim:</strong> {application.company.contactEmail || '—'}</p>
          </div>
        </div>
      </div>

      {/* Dates & Status */}
      <div className="rounded-lg border border-gray-200 p-4">
        <div className="flex items-center justify-between border-b pb-2">
          <div className="flex items-center gap-2 font-bold text-navy text-sm">
            <Calendar className="h-4 w-4 text-navy" />
            <span>Staj Dönemi ve Durumu</span>
          </div>
          {statusBadge}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-4 text-xs">
          <div>
            <span className="text-gray-500">Başlangıç Tarihi:</span>
            <p className="font-semibold text-gray-900 mt-0.5">{application.startDate}</p>
          </div>
          <div>
            <span className="text-gray-500">Bitiş Tarihi:</span>
            <p className="font-semibold text-gray-900 mt-0.5">{application.endDate}</p>
          </div>
        </div>
      </div>

      {/* Documents List */}
      <div className="rounded-lg border border-gray-200 p-4">
        <div className="flex items-center gap-2 font-bold text-navy text-sm border-b pb-2">
          <FileText className="h-4 w-4 text-navy" />
          <span>Yüklenen Başvuru Belgeleri</span>
        </div>
        <div className="mt-3 divide-y divide-gray-100">
          {application.documents.length === 0 ? (
            <p className="py-2 text-xs text-gray-500">Henüz belge yüklenmemiş.</p>
          ) : (
            application.documents.map((document) => (
              <div key={document.id} className="flex items-center justify-between py-2.5 text-xs">
                <div>
                  <p className="font-semibold text-gray-900">{document.documentTypeName}</p>
                  <p className="text-[11px] text-gray-500">
                    {document.originalFilename} (v{document.versionNumber})
                  </p>
                  {document.rejectionReason && (
                    <p className="text-[11px] text-red-600 mt-0.5">
                      Revizyon gerekçesi: {document.rejectionReason}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onPreviewDocument(document.downloadUrl, document.originalFilename)}
                    className="inline-flex items-center gap-1 rounded border border-navy/30 px-2.5 py-1 text-xs font-semibold text-navy hover:bg-navy/5 transition"
                  >
                    Görüntüle
                  </button>
                  <button
                    type="button"
                    onClick={() => onDownloadDocument(document.downloadUrl, document.originalFilename)}
                    className="inline-flex items-center gap-1 rounded border border-gray-300 px-2.5 py-1 text-xs font-semibold text-navy hover:bg-gray-50 transition"
                  >
                    <Download className="h-3 w-3" />
                    <span>İndir</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  )
}
