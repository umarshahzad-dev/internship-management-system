import { AlertTriangle, Calendar } from 'lucide-react'

interface ApplicationActiveTerm {
  termName: string
  applicationStart: string
  applicationEnd: string
  internshipStart?: string
  internshipEnd?: string
}

interface ApplicationScheduleSectionProps {
  startDate: string
  onStartDateChange: (date: string) => void
  endDate: string
  onEndDateChange: (date: string) => void
  activeTerm?: ApplicationActiveTerm
  isDateWithinTerm: boolean
  calculatedWorkingDays: number
  isWorkingDaysValid: boolean
  minInternshipDays: number
  maxInternshipDays: number
  scopes: string[]
  onScopesChange: (scopes: string[]) => void
  scopeOtherNote: string
  onScopeOtherNoteChange: (note: string) => void
  isRemote: boolean
  onRemoteChange: (isRemote: boolean) => void
  isPaidInternship: boolean
  onPaidInternshipChange: (isPaid: boolean) => void
}

const SCOPE_OPTIONS = [
  { id: 'SOFTWARE', label: 'Yazılım Geliştirme' },
  { id: 'HARDWARE', label: 'Donanım ve Gömülü Sistemler' },
  { id: 'NETWORK', label: 'Ağ ve Siber Güvenlik' },
  { id: 'PROJECT', label: 'Proje Yönetimi ve Analiz' },
  { id: 'OTHER', label: 'Diğer' },
]

export function ApplicationScheduleSection({
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
  activeTerm,
  isDateWithinTerm,
  calculatedWorkingDays,
  isWorkingDaysValid,
  minInternshipDays,
  maxInternshipDays,
  scopes,
  onScopesChange,
  scopeOtherNote,
  onScopeOtherNoteChange,
  isRemote,
  onRemoteChange,
  isPaidInternship,
  onPaidInternshipChange,
}: ApplicationScheduleSectionProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-6 animate-in fade-in-50">
      <div className="border-b border-gray-100 pb-4">
        <h3 className="text-base font-bold text-navy">Adım 2: Staj Tarihleri ve Kapsamı</h3>
        <p className="text-xs text-gray-500 mt-1">
          Staj başlangıç ve bitiş tarihlerini belirleyiniz. Sistem resmî tatilleri ve hafta sonlarını otomatik olarak düşecektir.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
            Başlangıç Tarihi *
          </label>
          <input
            type="date"
            required
            value={startDate}
            onChange={(event) => onStartDateChange(event.target.value)}
            className="w-full rounded-xl border border-gray-300 p-3 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
            Bitiş Tarihi *
          </label>
          <input
            type="date"
            required
            value={endDate}
            onChange={(event) => onEndDateChange(event.target.value)}
            className="w-full rounded-xl border border-gray-300 p-3 text-sm"
          />
        </div>
      </div>

      {activeTerm && activeTerm.internshipStart && activeTerm.internshipEnd && (
        <div className="p-3 bg-blue-50/80 border border-blue-200 rounded-xl text-xs text-blue-900 flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold">
            {activeTerm.termName} Staj Dönemi Aralığı: {activeTerm.internshipStart} — {activeTerm.internshipEnd}
          </span>
          <span className="text-gray-500">
            Başvuru Dönemi: {activeTerm.applicationStart} — {activeTerm.applicationEnd}
          </span>
        </div>
      )}

      {!isDateWithinTerm && activeTerm?.internshipStart && activeTerm?.internshipEnd && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2 font-medium">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>
            Seçilen staj tarihleri, aktif akademik dönemin staj tarih aralığı ({activeTerm.internshipStart} – {activeTerm.internshipEnd}) dışında kalamaz.
          </span>
        </div>
      )}

      <div
        className={`p-4 rounded-xl border flex items-center justify-between transition ${
          isWorkingDaysValid
            ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
            : 'bg-amber-50 border-amber-200 text-amber-950'
        }`}
      >
        <div className="flex items-center gap-3">
          <Calendar
            className={`h-5 w-5 ${isWorkingDaysValid ? 'text-emerald-700' : 'text-amber-700'}`}
          />
          <div>
            <p className="text-sm font-bold">
              Hesaplanan İş Günü: <span className="text-lg">{calculatedWorkingDays} Gün</span>
            </p>
            <p className="text-xs text-gray-600">
              (Pazartesi-Cuma strictly 5 gün; resmî tatiller ve hafta sonları hariç)
            </p>
          </div>
        </div>

        {calculatedWorkingDays < minInternshipDays && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-200/60 text-amber-900 text-xs font-bold shrink-0">
            <AlertTriangle className="h-4 w-4" />
            Bölüm asgarisi {minInternshipDays} iş günüdür!
          </span>
        )}
        {calculatedWorkingDays > maxInternshipDays && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-200/60 text-amber-900 text-xs font-bold shrink-0">
            <AlertTriangle className="h-4 w-4" />
            Bölüm azamisi {maxInternshipDays} iş günüdür!
          </span>
        )}
      </div>

      <div className="space-y-3">
        <label className="block text-xs font-bold uppercase tracking-wider text-gray-700">
          Staj Kapsamı ve Alanları *
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {SCOPE_OPTIONS.map((option) => {
            const checked = scopes.includes(option.id)
            return (
              <label
                key={option.id}
                className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition ${
                  checked
                    ? 'border-navy bg-navy/5 text-navy font-bold'
                    : 'border-gray-200 hover:bg-gray-50 text-gray-700'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(event) => {
                    if (event.target.checked) {
                      onScopesChange([...scopes, option.id])
                    } else {
                      onScopesChange(scopes.filter((scope) => scope !== option.id))
                    }
                  }}
                  className="rounded text-navy focus:ring-navy h-4 w-4"
                />
                <span className="text-sm">{option.label}</span>
              </label>
            )
          })}
        </div>

        {scopes.includes('OTHER') && (
          <div className="mt-3">
            <label className="block text-xs font-bold text-gray-700 mb-1">Diğer Kapsam Detayı *</label>
            <input
              type="text"
              required
              value={scopeOtherNote}
              onChange={(event) => onScopeOtherNoteChange(event.target.value)}
              placeholder="Kapsamı belirtiniz..."
              className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
            />
          </div>
        )}
      </div>

      <div className="flex items-center justify-between p-4 rounded-xl border border-gray-200 bg-gray-50/50">
        <div>
          <p className="text-sm font-bold text-navy">Uzaktan / Hibrit Staj (Remote)</p>
          <p className="text-xs text-gray-500 mt-0.5">
            Staj çalışmaları uzaktan veya çevrimiçi yürütülecekse işaretleyiniz (Başvuru Formuna uzaktan çalışma maddesi eklenir).
          </p>
        </div>
        <label className="relative inline-flex items-center cursor-pointer">
          <input
            type="checkbox"
            checked={isRemote}
            onChange={(event) => onRemoteChange(event.target.checked)}
            className="sr-only peer"
          />
          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-navy" />
        </label>
      </div>

      <div className="flex items-center justify-between p-4 rounded-xl border border-gray-200 bg-gray-50/50">
        <div>
          <p className="text-sm font-bold text-navy">Ücretli Staj (İşletmeden Ücret Alınacak)</p>
          <p className="text-xs text-gray-500 mt-0.5">
            İşletme tarafından stajyer ücreti ödenecekse işaretleyiniz. 3308 sayılı kanun gereği ücretli stajlarda "İşsizlik Fonu Katkı Belgesi" yüklenmesi zorunludur.
          </p>
        </div>
        <label className="relative inline-flex items-center cursor-pointer">
          <input
            type="checkbox"
            id="paid-internship-toggle"
            checked={isPaidInternship}
            onChange={(event) => onPaidInternshipChange(event.target.checked)}
            className="sr-only peer"
          />
          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-navy" />
        </label>
      </div>
    </div>
  )
}
