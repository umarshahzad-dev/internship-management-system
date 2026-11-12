import { useEffect, useRef, useState } from 'react'
import { Button, Input, Modal } from '../../../components/ui'
import { DepartmentSelect } from '../../departments/components/DepartmentSelect'
import type { CalendarRow } from '../api/calendar'

export type TermForm = {
  termName: string
  applicationStart: string
  applicationEnd: string
  internshipStart: string
  internshipEnd: string
}

export type HolidayForm = {
  holidayDate: string
  name: string
  departmentId: string
}

type TermKey = keyof TermForm
const emptyTerm: TermForm = {
  termName: '',
  applicationStart: '',
  applicationEnd: '',
  internshipStart: '',
  internshipEnd: '',
}
const emptyHoliday: HolidayForm = { holidayDate: '', name: '', departmentId: '' }

function termValidation(form: TermForm): Partial<Record<TermKey, string>> {
  const errors: Partial<Record<TermKey, string>> = {}
  if (form.termName.trim().length < 3) errors.termName = 'Dönem adı en az 3 karakter olmalıdır'
  else if (form.termName.trim().length > 100) errors.termName = 'Dönem adı en fazla 100 karakter olabilir'
  if (!form.applicationStart) errors.applicationStart = 'Başvuru başlangıcı zorunludur'
  if (!form.applicationEnd) errors.applicationEnd = 'Başvuru bitişi zorunludur'
  if (!form.internshipStart) errors.internshipStart = 'Staj başlangıcı zorunludur'
  if (!form.internshipEnd) errors.internshipEnd = 'Staj bitişi zorunludur'
  if (form.applicationStart && form.applicationEnd && form.applicationEnd <= form.applicationStart) {
    errors.applicationEnd = 'Başvuru bitişi başlangıçtan sonra olmalıdır'
  }
  if (form.internshipStart && form.internshipEnd && form.internshipEnd <= form.internshipStart) {
    errors.internshipEnd = 'Staj bitişi başlangıçtan sonra olmalıdır'
  }
  return errors
}

type FormModalProps<Form> = {
  open: boolean
  row: CalendarRow | null
  onClose: () => void
  onSubmit: (form: Form) => void
  loading: boolean
}

export function HolidayFormModal({
  open,
  row,
  onClose,
  onSubmit,
  loading,
}: FormModalProps<HolidayForm>) {
  const [form, setForm] = useState<HolidayForm>(emptyHoliday)
  const [errors, setErrors] = useState<Partial<Record<'holidayDate' | 'name', string>>>({})
  const dateRef = useRef<HTMLInputElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setForm(
        row
          ? {
              holidayDate: String(row.holidayDate ?? ''),
              name: String(row.name ?? ''),
              departmentId: String(row.departmentId ?? ''),
            }
          : emptyHoliday,
      )
      setErrors({})
    }
  }, [open, row])

  const valid = Boolean(
    form.holidayDate && form.name.trim().length >= 3 && form.name.trim().length <= 255,
  )
  const submit = () => {
    const next: Partial<Record<'holidayDate' | 'name', string>> = {}
    if (!form.holidayDate) next.holidayDate = 'Tarih zorunludur'
    if (form.name.trim().length < 3) next.name = 'Açıklama en az 3 karakter olmalıdır'
    else if (form.name.trim().length > 255) next.name = 'Açıklama en fazla 255 karakter olabilir'
    setErrors(next)
    const first = Object.keys(next)[0]
    if (first === 'holidayDate') dateRef.current?.focus()
    else if (first === 'name') nameRef.current?.focus()
    if (Object.keys(next).length === 0) onSubmit(form)
  }

  return (
    <Modal open={open} title={row ? 'Resmi tatili düzenle' : 'Resmi tatil ekle'} onClose={onClose}>
      <div className="grid gap-3">
        <Input
          ref={dateRef}
          label="Tarih"
          type="date"
          value={form.holidayDate}
          error={errors.holidayDate}
          onChange={(event) => {
            setForm({ ...form, holidayDate: event.target.value })
            setErrors({ ...errors, holidayDate: undefined })
          }}
        />
        <Input
          ref={nameRef}
          label="Açıklama"
          value={form.name}
          error={errors.name}
          onChange={(event) => {
            setForm({ ...form, name: event.target.value })
            setErrors({ ...errors, name: undefined })
          }}
        />
        <DepartmentSelect
          value={form.departmentId}
          onChange={(departmentId) => setForm({ ...form, departmentId })}
          placeholder="Tüm Üniversite"
        />
        <Button loading={loading} disabled={loading || !valid} onClick={submit}>
          Kaydet
        </Button>
      </div>
    </Modal>
  )
}

export function TermFormModal({ open, row, onClose, onSubmit, loading }: FormModalProps<TermForm>) {
  const [form, setForm] = useState<TermForm>(emptyTerm)
  const [errors, setErrors] = useState<Partial<Record<TermKey, string>>>({})
  const refs = useRef<Partial<Record<TermKey, HTMLInputElement | null>>>({})

  useEffect(() => {
    if (open) {
      setForm(
        row
          ? {
              termName: String(row.termName ?? ''),
              applicationStart: String(row.applicationStart ?? ''),
              applicationEnd: String(row.applicationEnd ?? ''),
              internshipStart: String(row.internshipStart ?? ''),
              internshipEnd: String(row.internshipEnd ?? ''),
            }
          : emptyTerm,
      )
      setErrors({})
    }
  }, [open, row])

  const currentErrors = termValidation(form)
  const valid = Object.keys(currentErrors).length === 0
  const labels: Record<TermKey, string> = {
    termName: 'Dönem adı',
    applicationStart: 'Başvuru başlangıcı',
    applicationEnd: 'Başvuru bitişi',
    internshipStart: 'Staj başlangıcı',
    internshipEnd: 'Staj bitişi',
  }
  const submit = () => {
    const next = termValidation(form)
    setErrors(next)
    const first = Object.keys(next)[0] as TermKey | undefined
    if (first) refs.current[first]?.focus()
    else onSubmit(form)
  }

  return (
    <Modal open={open} title={row ? 'Akademik dönemi düzenle' : 'Akademik dönem ekle'} onClose={onClose}>
      <div className="grid gap-3">
        {(Object.keys(labels) as TermKey[]).map((key) => (
          <Input
            key={key}
            ref={(node) => {
              refs.current[key] = node
            }}
            label={labels[key]}
            type={key === 'termName' ? 'text' : 'date'}
            value={form[key]}
            error={errors[key]}
            onChange={(event) => {
              setForm((current) => ({ ...current, [key]: event.target.value }))
              setErrors((current) => ({ ...current, [key]: undefined }))
            }}
          />
        ))}
        <Button loading={loading} disabled={loading || !valid} onClick={submit}>
          Kaydet
        </Button>
      </div>
    </Modal>
  )
}
