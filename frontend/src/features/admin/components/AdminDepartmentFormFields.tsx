import { Input, Select } from '../../../components/ui'
import ktunData from '../../../data/ktun-departments.json'

type FormValues = Record<string, unknown>
type FormErrors = Record<string, string>

interface AdminDepartmentFormFieldsProps {
  form: FormValues
  fieldErrors: FormErrors
  onFieldChange: (key: string, value: unknown) => void
}

export function AdminDepartmentFormFields({
  form,
  fieldErrors,
  onFieldChange,
}: AdminDepartmentFormFieldsProps) {
  const availableDepartments =
    ktunData.find((item) => item.faculty === form.facultyName)?.departments ?? []

  return (
    <>
      <Select
        label="Fakülte Seçiniz"
        value={String(form.facultyName ?? '')}
        onChange={(event) => {
          onFieldChange('facultyName', event.target.value)
          onFieldChange('name', '')
        }}
        options={[
          { value: '', label: 'Fakülte seçin...' },
          ...ktunData.map((item) => ({ value: item.faculty, label: item.faculty })),
        ]}
        error={fieldErrors.facultyName}
      />
      {availableDepartments.length > 0 ? (
        <Select
          label="Bölüm Seçiniz"
          value={String(form.name ?? '')}
          onChange={(event) => onFieldChange('name', event.target.value)}
          options={[
            { value: '', label: 'Bölüm seçin...' },
            ...availableDepartments.map((department) => ({
              value: department,
              label: department,
            })),
          ]}
          error={fieldErrors.name}
        />
      ) : (
        <Input
          label="Bölüm adı"
          value={String(form.name ?? '')}
          error={fieldErrors.name}
          onChange={(event) => onFieldChange('name', event.target.value)}
          placeholder="Bölüm adını yazınız"
        />
      )}
      <div className="mt-2 grid grid-cols-2 gap-3">
        <Input
          label="Asgari Staj Günü"
          type="number"
          value={String(form.minInternshipDays ?? 20)}
          onChange={(event) =>
            onFieldChange('minInternshipDays', Number(event.target.value))
          }
        />
        <Input
          label="Azami Staj Günü"
          type="number"
          value={String(form.maxInternshipDays ?? 60)}
          onChange={(event) =>
            onFieldChange('maxInternshipDays', Number(event.target.value))
          }
        />
      </div>
    </>
  )
}
