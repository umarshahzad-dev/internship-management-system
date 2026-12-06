import { Globe, Mail, MapPin, Phone, X } from 'lucide-react'
import type { StudentCompany } from '../types'

type StudentCompanyDetailModalProps = {
  company: StudentCompany
  onClose: () => void
}

export function StudentCompanyDetailModal({ company, onClose }: StudentCompanyDetailModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 animate-in fade-in-50">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-5 animate-in zoom-in-95">
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-bold text-navy">{company.name}</h3>
              {company.isVerified && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                  Doğrulanmış
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-0.5">{company.industry}</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-navy p-1 rounded-lg hover:bg-gray-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-gray-50">
              <span className="text-gray-400 block font-medium">Vergi Kimlik No:</span>
              <p className="font-bold text-navy mt-0.5">{company.taxNumber}</p>
            </div>
            <div className="p-3 rounded-xl bg-gray-50">
              <span className="text-gray-400 block font-medium">SGK Sicil No:</span>
              <p className="font-bold text-navy mt-0.5">
                {company.sgkNumber || 'Belirtilmedi'}
              </p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-gray-50 space-y-2">
            <p className="flex items-center gap-2 text-gray-700">
              <MapPin className="h-4 w-4 text-navy shrink-0" />
              <span>
                {company.address}, {company.city}
              </span>
            </p>

            <p className="flex items-center gap-2 text-gray-700">
              <Mail className="h-4 w-4 text-navy shrink-0" />
              <a
                href={`mailto:${company.contactEmail}`}
                className="text-navy font-bold hover:underline"
              >
                {company.contactEmail}
              </a>
            </p>

            {company.contactPhone && (
              <p className="flex items-center gap-2 text-gray-700">
                <Phone className="h-4 w-4 text-navy shrink-0" />
                <span>{company.contactPhone}</span>
              </p>
            )}

            {company.website && (
              <p className="flex items-center gap-2 text-gray-700">
                <Globe className="h-4 w-4 text-navy shrink-0" />
                <a
                  href={
                    company.website.startsWith('http')
                      ? company.website
                      : `https://${company.website}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-navy font-bold hover:underline"
                >
                  {company.website}
                </a>
              </p>
            )}
          </div>
        </div>

        <div className="border-t border-gray-100 pt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-gray-100 text-xs font-bold text-gray-700 hover:bg-gray-200 transition"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  )
}
