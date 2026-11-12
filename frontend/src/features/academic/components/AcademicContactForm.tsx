import { Button, Input, Panel } from '../../../components/ui'

interface AcademicContactFormProps {
  phone: string
  address: string
  phoneError: string | null
  isDirty: boolean
  isSaving: boolean
  onPhoneChange: (phone: string) => void
  onAddressChange: (address: string) => void
  onSave: () => void
}

export function AcademicContactForm({
  phone,
  address,
  phoneError,
  isDirty,
  isSaving,
  onPhoneChange,
  onAddressChange,
  onSave,
}: AcademicContactFormProps) {
  return (
    <Panel
      title="İletişim Bilgileri"
      description="Öğrencileriniz ve idari birimler ile iletişim için güncel bilgilerinizi giriniz."
    >
      <form
        onSubmit={(event) => {
          event.preventDefault()
          onSave()
        }}
        className="space-y-4"
      >
        <div>
          <Input
            label="İletişim Telefonu"
            id="academic-phone"
            type="tel"
            placeholder="0 (5XX) XXX XX XX"
            value={phone}
            onChange={(event) => onPhoneChange(event.target.value)}
            error={phoneError || undefined}
            helperText={phoneError || 'Dahili veya cep telefonu numarası'}
          />
        </div>

        <div>
          <label htmlFor="academic-address" className="mb-1 block text-sm font-medium text-gray-700">
            Ofis / Çalışma Adresi
          </label>
          <textarea
            id="academic-address"
            rows={3}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/20"
            placeholder="Fakülte Binası, Kat: 2, Oda: 204"
            value={address}
            onChange={(event) => onAddressChange(event.target.value)}
          />
        </div>

        <div className="flex justify-end pt-2">
          <Button
            type="submit"
            id="save-academic-profile-btn"
            loading={isSaving}
            disabled={!isDirty || Boolean(phoneError) || isSaving}
          >
            Değişiklikleri Kaydet
          </Button>
        </div>
      </form>
    </Panel>
  )
}
