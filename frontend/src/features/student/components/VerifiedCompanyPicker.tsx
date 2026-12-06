import { Check } from 'lucide-react'
import type { StudentCompany } from '../types'

interface VerifiedCompanyPickerProps {
  companies: StudentCompany[]
  selectedCompanyId: string
  onSelectedCompanyChange: (companyId: string) => void
  companySearch: string
  onCompanySearchChange: (search: string) => void
}

export function VerifiedCompanyPicker({
  companies,
  selectedCompanyId,
  onSelectedCompanyChange,
  companySearch,
  onCompanySearchChange,
}: VerifiedCompanyPickerProps) {
  const filteredCompanies = companies.filter(
    (company) =>
      company.name.toLowerCase().includes(companySearch.toLowerCase()) ||
      company.city.toLowerCase().includes(companySearch.toLowerCase()),
  )

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
          Firma Ara ve Seç
        </label>
        <input
          type="text"
          placeholder="Firma adı veya şehir ile filtrele..."
          value={companySearch}
          onChange={(event) => onCompanySearchChange(event.target.value)}
          className="w-full rounded-xl border border-gray-300 p-3 text-sm focus:border-navy focus:outline-none focus:ring-1 focus:ring-navy"
        />
      </div>

      <div className="max-h-52 overflow-y-auto divide-y divide-gray-100 border border-gray-200 rounded-xl">
        {filteredCompanies.length === 0 ? (
          <div className="p-4 text-center text-xs text-gray-400">
            Eşleşen doğrulanmış firma bulunamadı. "Yeni Firma Ekle" sekmesini kullanabilirsiniz.
          </div>
        ) : (
          filteredCompanies.map((company) => {
            const isSelected = selectedCompanyId === company.id
            return (
              <button
                key={company.id}
                type="button"
                onClick={() => onSelectedCompanyChange(company.id)}
                className={`w-full flex items-center justify-between p-3.5 text-left transition ${
                  isSelected ? 'bg-navy/5 text-navy font-bold' : 'hover:bg-gray-50 text-gray-800'
                }`}
              >
                <div>
                  <p className="text-sm font-semibold">{company.name}</p>
                  <p className="text-xs text-gray-500">
                    {company.city} · {company.industry} · Vergi No: {company.taxNumber}
                  </p>
                </div>
                {isSelected && <Check className="h-4 w-4 text-navy shrink-0" />}
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}
