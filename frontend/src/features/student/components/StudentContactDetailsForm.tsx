import type { FormEvent } from 'react'

interface StudentContactDetailsFormProps {
  phone: string
  address: string
  saving: boolean
  onPhoneChange: (phone: string) => void
  onAddressChange: (address: string) => void
  onSubmit: (event: FormEvent) => void
}

export function StudentContactDetailsForm({
  phone,
  address,
  saving,
  onPhoneChange,
  onAddressChange,
  onSubmit,
}: StudentContactDetailsFormProps) {
  return (
    <form onSubmit={onSubmit} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="p-6 border-b border-slate-200">
        <h2 className="text-base font-semibold text-slate-900">İletişim Bilgileri</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Staj süreçleri ve SGK bildirimleri için telefon ve adres bilgilerinizin güncel olması zorunludur.
        </p>
      </div>

      <div className="p-6 space-y-5">
        <div>
          <label htmlFor="student-phone" className="block text-sm font-medium text-slate-700 mb-1">
            Cep Telefonu <span className="text-rose-500">*</span>
          </label>
          <div className="relative rounded-lg shadow-sm">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
            </div>
            <input
              id="student-phone"
              type="tel"
              value={phone}
              onChange={(event) => onPhoneChange(event.target.value)}
              placeholder="05XX XXX XX XX"
              className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
        </div>

        <div>
          <label htmlFor="student-address" className="block text-sm font-medium text-slate-700 mb-1">
            İkametgah Adresi <span className="text-rose-500">*</span>
          </label>
          <textarea
            id="student-address"
            rows={3}
            value={address}
            onChange={(event) => onAddressChange(event.target.value)}
            placeholder="Mahalle, Cadde/Sokak, Bina No, Daire, İlçe / İl"
            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 resize-y"
          />
        </div>
      </div>

      <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end">
        <button
          type="submit"
          id="save-profile-btn"
          aria-label="Değişiklikleri Kaydet"
          disabled={saving}
          style={{ backgroundColor: '#003366', color: '#ffffff' }}
          className="inline-flex items-center px-5 py-2.5 bg-navy hover:bg-[#002b57] disabled:opacity-50 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors focus:ring-2 focus:ring-offset-2 focus:ring-navy"
        >
          {saving ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
              </svg>
              Kaydediliyor...
            </>
          ) : (
            'Kaydet'
          )}
        </button>
      </div>
    </form>
  )
}
