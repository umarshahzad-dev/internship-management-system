import { CheckCircle2, MapPin } from 'lucide-react'
import type { StudentCompany } from '../types'

interface StudentCompanyListProps {
  companies: StudentCompany[]
  onSelect: (company: StudentCompany) => void
}

export function StudentCompanyList({ companies, onSelect }: StudentCompanyListProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {companies.map((company) => (
        <div
          key={company.id}
          onClick={() => onSelect(company)}
          className="flex flex-col justify-between p-5 rounded-2xl border border-gray-200 bg-white shadow-sm hover:shadow-md hover:border-navy/30 cursor-pointer transition"
        >
          <div>
            <div className="flex items-start justify-between gap-2 mb-2">
              <h4 className="text-sm font-bold text-navy truncate">{company.name}</h4>
              {company.isVerified && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 shrink-0">
                  <CheckCircle2 className="h-3 w-3" />
                  Doğrulanmış
                </span>
              )}
            </div>

            <p className="text-xs text-gray-500 flex items-center gap-1 mb-1">
              <MapPin className="h-3 w-3 text-gray-400" />
              {company.city}
            </p>

            <p className="text-xs text-navy font-semibold mb-3">{company.industry}</p>
          </div>

          <div className="border-t border-gray-100 pt-3 flex items-center justify-between text-xs text-gray-400">
            <span>VKN: {company.taxNumber}</span>
            <span className="text-navy font-bold hover:underline">Detaylar</span>
          </div>
        </div>
      ))}
    </div>
  )
}
