import type { FormEvent } from 'react'
import { Button, Input, Panel } from '../../../components/ui'

interface ProfileContactDetailsFormProps {
  firstName: string
  lastName: string
  phone: string
  address: string
  dirty: boolean
  isSaving: boolean
  onPhoneChange: (value: string) => void
  onAddressChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

export function ProfileContactDetailsForm({
  firstName,
  lastName,
  phone,
  address,
  dirty,
  isSaving,
  onPhoneChange,
  onAddressChange,
  onSubmit,
}: ProfileContactDetailsFormProps) {
  return (
    <Panel
      title="Kişisel ve İletişim Bilgileri"
      description="Sistem bildirimleri ve kurum içi iletişim için bilgilerinizi güncel tutun."
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Ad"
            value={firstName}
            disabled
            helperText="Ad ve soyad kurumsal kayıtlardan gelir, değiştirilemez."
          />
          <Input label="Soyad" value={lastName} disabled />
        </div>

        <div>
          <Input
            label="İletişim Telefonu"
            type="tel"
            placeholder="0 (5XX) XXX XX XX"
            value={phone}
            onChange={(event) => onPhoneChange(event.target.value)}
            helperText="Dahili veya cep telefonu numarası"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            İkametgah / Ofis Adresi
          </label>
          <textarea
            rows={3}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/20"
            placeholder="Bina, Kat, Oda no veya İkamet adresi"
            value={address}
            onChange={(event) => onAddressChange(event.target.value)}
          />
        </div>

        <div className="flex justify-end pt-2">
          <Button
            type="submit"
            id="save-profile-btn"
            disabled={!dirty || isSaving}
            loading={isSaving}
          >
            Değişiklikleri kaydet
          </Button>
        </div>
      </form>
    </Panel>
  )
}
