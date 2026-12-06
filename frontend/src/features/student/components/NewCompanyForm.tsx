import type { NewCompanyDraftDetails } from '../model/application-payload'

interface NewCompanyFormProps {
  company: NewCompanyDraftDetails
  onCompanyChange: (company: NewCompanyDraftDetails) => void
}

export function NewCompanyForm({ company, onCompanyChange }: NewCompanyFormProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-gray-50/50 border border-gray-200">
      <div className="sm:col-span-2">
        <label className="block text-xs font-bold text-gray-700 mb-1">Firma Tam Adı *</label>
        <input
          type="text"
          required
          value={company.name}
          onChange={(event) => onCompanyChange({ ...company, name: event.target.value })}
          placeholder="Örn: Aselsan Konya Silah Sistemleri A.Ş."
          className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-gray-700 mb-1">Vergi Kimlik Numarası *</label>
        <input
          type="text"
          required
          value={company.taxNumber}
          onChange={(event) => onCompanyChange({ ...company, taxNumber: event.target.value })}
          placeholder="10 haneli VKN"
          className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-gray-700 mb-1">SGK Sicil Numarası</label>
        <input
          type="text"
          value={company.sgkNumber}
          onChange={(event) => onCompanyChange({ ...company, sgkNumber: event.target.value })}
          placeholder="İsteğe bağlı"
          className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-gray-700 mb-1">İl / Şehir *</label>
        <input
          type="text"
          required
          value={company.city}
          onChange={(event) => onCompanyChange({ ...company, city: event.target.value })}
          placeholder="Konya"
          className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-gray-700 mb-1">Sektör *</label>
        <input
          type="text"
          required
          value={company.industry}
          onChange={(event) => onCompanyChange({ ...company, industry: event.target.value })}
          placeholder="Savunma Sanayii / Bilişim"
          className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
        />
      </div>

      <div className="sm:col-span-2">
        <label className="block text-xs font-bold text-gray-700 mb-1">Açık Adres *</label>
        <input
          type="text"
          required
          value={company.address}
          onChange={(event) => onCompanyChange({ ...company, address: event.target.value })}
          placeholder="Cadde, Mahalle, No, İlçe"
          className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-gray-700 mb-1">İletişim E-posta *</label>
        <input
          type="email"
          required
          value={company.contactEmail}
          onChange={(event) => onCompanyChange({ ...company, contactEmail: event.target.value })}
          placeholder="staj@firma.example"
          className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
        />
      </div>

      <div>
        <label className="block text-xs font-bold text-gray-700 mb-1">Telefon Numarası</label>
        <input
          type="tel"
          value={company.phone}
          onChange={(event) => onCompanyChange({ ...company, phone: event.target.value })}
          placeholder="0332..."
          className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
        />
      </div>
    </div>
  )
}
