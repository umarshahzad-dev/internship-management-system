import { useState } from 'react'
import { Button, Input } from '../../../components/ui'

interface InternshipDraftEditFormProps {
  initial: { companyId?: string; startDate: string; endDate: string }
  onSubmit: (value: { companyId: string; startDate: string; endDate: string }) => void
  onCancel?: () => void
  loading?: boolean
}

export function InternshipDraftEditForm({
  initial,
  onSubmit,
  onCancel,
  loading = false,
}: InternshipDraftEditFormProps) {
  const [value, setValue] = useState({
    companyId: initial.companyId ?? '',
    startDate: initial.startDate,
    endDate: initial.endDate,
  })

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <Input
        label="Kurum ID"
        value={value.companyId}
        onChange={(event) => setValue({ ...value, companyId: event.target.value })}
      />
      <Input
        label="Başlangıç"
        type="date"
        value={value.startDate}
        onChange={(event) => setValue({ ...value, startDate: event.target.value })}
      />
      <Input
        label="Bitiş"
        type="date"
        value={value.endDate}
        onChange={(event) => setValue({ ...value, endDate: event.target.value })}
      />
      <div className="flex gap-2 sm:col-span-3">
        <Button loading={loading} onClick={() => onSubmit(value)}>
          Taslağı kaydet
        </Button>
        {onCancel ? (
          <Button variant="outline" onClick={onCancel}>
            Vazgeç
          </Button>
        ) : null}
      </div>
    </div>
  )
}
