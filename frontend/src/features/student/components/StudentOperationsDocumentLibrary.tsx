import { Download, ExternalLink } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { Panel } from '../../../components/ui'
import {
  officialTemplateDocuments,
  resolveStudentDocumentHref,
  studentOperationsDocuments,
} from '../model/operations-documents'

const completionStatuses = new Set(['EVALUATION', 'GRADED', 'COMPLETED'])

interface StudentOperationsDocumentLibraryProps {
  internshipId?: string
  internshipStatus?: string
}

export function StudentOperationsDocumentLibrary({
  internshipId,
  internshipStatus,
}: StudentOperationsDocumentLibraryProps) {
  const defterAvailable = Boolean(internshipStatus && completionStatuses.has(internshipStatus))

  return (
    <Panel
      className="mt-4"
      title="Resmi belge ve şablonlar"
      description="KTUN staj yönergesinde kullanılan belgeleri yerel olarak indirin; sistem dışı formları işvereninizle imzalayın."
    >
      <div className="grid gap-2 md:grid-cols-2">
        {studentOperationsDocuments.map((document) => {
          const href = resolveStudentDocumentHref(document.endpoint, internshipId)

          return (
            <div
              key={document.label}
              className="flex items-start justify-between gap-3 border-b border-gray-100 py-3 text-sm"
            >
              <div>
                <p className="font-semibold text-navy">{document.label}</p>
                <p className="mt-1 text-xs text-gray-500">{document.guidance}</p>
              </div>
              {href ? (
                <NavLink
                  className="inline-flex shrink-0 items-center gap-1 font-semibold text-navy underline"
                  to={href}
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Oluştur
                </NavLink>
              ) : null}
            </div>
          )
        })}
        {officialTemplateDocuments.map((document) => (
          <div
            key={document.href}
            className="flex items-center justify-between gap-3 border-b border-gray-100 py-3 text-sm"
          >
            <span className="font-medium text-navy">{document.label}</span>
            <a
              className="inline-flex shrink-0 items-center gap-1 font-semibold text-navy underline"
              href={document.href}
              download
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Şablonu indir
            </a>
          </div>
        ))}
        {defterAvailable ? (
          <div className="flex items-center justify-between gap-3 border-b border-gray-100 py-3 text-sm">
            <span className="font-semibold text-navy">Staj defteri (sistem üretimi)</span>
            <NavLink
              className="inline-flex items-center gap-1 font-semibold text-red underline"
              to={internshipId ? `/internships/${internshipId}/staj-defteri` : '/internships'}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              PDF indir
            </NavLink>
          </div>
        ) : (
          <div className="flex items-center gap-2 border-b border-gray-100 py-3 text-sm text-gray-500">
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            Staj defteri, değerlendirme aşamasından sonra erişime açılır.
          </div>
        )}
      </div>
    </Panel>
  )
}
