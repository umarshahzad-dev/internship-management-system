export interface SupervisorInformation {
  fullName: string
  branch: string
  title: string
  email: string
}

interface SupervisorInformationSectionProps {
  supervisor: SupervisorInformation
  onChange: (supervisor: SupervisorInformation) => void
}

const SUPERVISOR_BRANCHES = [
  'Yazılım',
  'Bilgisayar',
  'Elektronik',
  'Sistem',
  'Diğer',
]

export function SupervisorInformationSection({
  supervisor,
  onChange,
}: SupervisorInformationSectionProps) {
  return (
    <div className="border-t border-gray-100 pt-5 space-y-4">
      <h4 className="text-sm font-bold text-navy uppercase tracking-wider">
        Kurum Staj Sorumlusu (Mühendis / Yetkili)
      </h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1">Ad Soyad *</label>
          <input
            type="text"
            required
            value={supervisor.fullName}
            onChange={(event) => onChange({ ...supervisor, fullName: event.target.value })}
            placeholder="Örn: Dr. Ahmet Yılmaz"
            className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1">Branş *</label>
          <select
            value={supervisor.branch}
            onChange={(event) => onChange({ ...supervisor, branch: event.target.value })}
            className="w-full rounded-xl border border-gray-300 p-2.5 text-sm bg-white"
          >
            {SUPERVISOR_BRANCHES.map((branch) => (
              <option key={branch} value={branch}>
                {branch}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1">Unvan *</label>
          <input
            type="text"
            required
            value={supervisor.title}
            onChange={(event) => onChange({ ...supervisor, title: event.target.value })}
            placeholder="Örn: Kıdemli Yazılım Mühendisi"
            className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1">
            Yetkili E-posta Adresi *
          </label>
          <input
            type="email"
            required
            value={supervisor.email}
            onChange={(event) => onChange({ ...supervisor, email: event.target.value })}
            placeholder="ahmet@firma.example"
            className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
          />
        </div>
      </div>
    </div>
  )
}
