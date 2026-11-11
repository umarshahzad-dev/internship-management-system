import { Check } from 'lucide-react'
import type { StudentCompany } from '../types'
import type { NewCompanyDraftDetails } from '../model/application-payload'

interface ApplicationCompanySectionProps {
  companyMode: 'SELECT' | 'NEW'
  onCompanyModeChange: (mode: 'SELECT' | 'NEW') => void
  companies: StudentCompany[]
  selectedCompanyId: string
  onSelectedCompanyChange: (companyId: string) => void
  companySearch: string
  onCompanySearchChange: (search: string) => void
  newCompany: NewCompanyDraftDetails
  onNewCompanyChange: (company: NewCompanyDraftDetails) => void
}

export function ApplicationCompanySection({
  companyMode,
  onCompanyModeChange,
  companies,
  selectedCompanyId,
  onSelectedCompanyChange,
  companySearch,
  onCompanySearchChange,
  newCompany,
  onNewCompanyChange,
}: ApplicationCompanySectionProps) {
  const filteredCompanies = companies.filter(
    (company) =>
      company.name.toLowerCase().includes(companySearch.toLowerCase()) ||
      company.city.toLowerCase().includes(companySearch.toLowerCase()),
  )

  return (
    <>
      <div className="flex rounded-xl bg-gray-100 p-1 max-w-md">
        <button
          type="button"
          onClick={() => onCompanyModeChange('SELECT')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
            companyMode === 'SELECT'
              ? 'bg-white text-navy shadow-sm'
              : 'text-gray-600 hover:text-navy'
          }`}
        >
          Doğrulanmış Firmalardan Seç
        </button>
        <button
          type="button"
          onClick={() => onCompanyModeChange('NEW')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
            companyMode === 'NEW'
              ? 'bg-white text-navy shadow-sm'
              : 'text-gray-600 hover:text-navy'
          }`}
        >
          + Yeni Firma Ekle
        </button>
      </div>

      {companyMode === 'SELECT' ? (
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
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-gray-50/50 border border-gray-200">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-gray-700 mb-1">Firma Tam Adı *</label>
            <input
              type="text"
              required
              value={newCompany.name}
              onChange={(event) => onNewCompanyChange({ ...newCompany, name: event.target.value })}
              placeholder="Örn: Aselsan Konya Silah Sistemleri A.Ş."
              className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Vergi Kimlik Numarası *</label>
            <input
              type="text"
              required
              value={newCompany.taxNumber}
              onChange={(event) => onNewCompanyChange({ ...newCompany, taxNumber: event.target.value })}
              placeholder="10 haneli VKN"
              className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">SGK Sicil Numarası</label>
            <input
              type="text"
              value={newCompany.sgkNumber}
              onChange={(event) => onNewCompanyChange({ ...newCompany, sgkNumber: event.target.value })}
              placeholder="İsteğe bağlı"
              className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">İl / Şehir *</label>
            <input
              type="text"
              required
              value={newCompany.city}
              onChange={(event) => onNewCompanyChange({ ...newCompany, city: event.target.value })}
              placeholder="Konya"
              className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Sektör *</label>
            <input
              type="text"
              required
              value={newCompany.industry}
              onChange={(event) => onNewCompanyChange({ ...newCompany, industry: event.target.value })}
              placeholder="Savunma Sanayii / Bilişim"
              className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-gray-700 mb-1">Açık Adres *</label>
            <input
              type="text"
              required
              value={newCompany.address}
              onChange={(event) => onNewCompanyChange({ ...newCompany, address: event.target.value })}
              placeholder="Cadde, Mahalle, No, İlçe"
              className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">İletişim E-posta *</label>
            <input
              type="email"
              required
              value={newCompany.contactEmail}
              onChange={(event) => onNewCompanyChange({ ...newCompany, contactEmail: event.target.value })}
              placeholder="staj@firma.example"
              className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Telefon Numarası</label>
            <input
              type="tel"
              value={newCompany.phone}
              onChange={(event) => onNewCompanyChange({ ...newCompany, phone: event.target.value })}
              placeholder="0332..."
              className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
            />
          </div>
        </div>
      )}
    </>
  )
}
