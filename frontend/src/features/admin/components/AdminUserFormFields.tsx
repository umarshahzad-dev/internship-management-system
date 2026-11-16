import { Input, Select } from '../../../components/ui'
import { DepartmentSelect } from '../../departments'

type FormValues = Record<string, unknown>
type FormErrors = Record<string, string>
type Option = { value: string; label: string }

interface AdminUserFormFieldsProps {
  modal: 'create' | 'edit' | null
  form: FormValues
  fieldErrors: FormErrors
  roles: Option[]
  currentUserId?: string
  editingId?: string
  onFieldChange: (key: string, value: unknown) => void
}

export function AdminUserFormFields({
  modal,
  form,
  fieldErrors,
  roles,
  currentUserId,
  editingId,
  onFieldChange,
}: AdminUserFormFieldsProps) {
  const role = String(form.role ?? 'STUDENT')

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label="Ad"
          value={String(form.firstName ?? '')}
          error={fieldErrors.firstName}
          onChange={(event) => onFieldChange('firstName', event.target.value)}
        />
        <Input
          label="Soyad"
          value={String(form.lastName ?? '')}
          error={fieldErrors.lastName}
          onChange={(event) => onFieldChange('lastName', event.target.value)}
        />
      </div>
      <Input
        label="E-posta"
        type="email"
        value={String(form.email ?? '')}
        error={fieldErrors.email}
        onChange={(event) => onFieldChange('email', event.target.value)}
      />
      <Select
        label="Rol"
        value={role}
        onChange={(event) => onFieldChange('role', event.target.value)}
        options={roles}
      />
      {role !== 'ADMIN' ? (
        <DepartmentSelect
          value={String(form.departmentId ?? '')}
          onChange={(value) => onFieldChange('departmentId', value)}
          placeholder="Bölüm seçin"
          required
          error={fieldErrors.departmentId}
        />
      ) : null}
      {role === 'STUDENT' ? (
        <>
          <Input
            label="Öğrenci numarası"
            value={String(form.studentNumber ?? '')}
            error={fieldErrors.studentNumber}
            onChange={(event) => onFieldChange('studentNumber', event.target.value)}
          />
          <Input
            label="T.C. Kimlik Numarası"
            maxLength={11}
            value={String(form.tcKimlik ?? '')}
            error={fieldErrors.tcKimlik}
            onChange={
              modal === 'edit'
                ? undefined
                : (event) => onFieldChange('tcKimlik', event.target.value)
            }
            disabled={modal === 'edit'}
            helperText={modal === 'edit' ? 'TC Kimlik numarası değiştirilemez' : undefined}
            placeholder="11 haneli T.C. Kimlik No"
          />
        </>
      ) : (
        <Input
          label="T.C. Kimlik Numarası (İsteğe bağlı)"
          maxLength={11}
          value={String(form.tcKimlik ?? '')}
          error={fieldErrors.tcKimlik}
          onChange={
            modal === 'edit'
              ? undefined
              : (event) => onFieldChange('tcKimlik', event.target.value)
          }
          disabled={modal === 'edit'}
          helperText={modal === 'edit' ? 'TC Kimlik numarası değiştirilemez' : undefined}
          placeholder="11 haneli T.C. Kimlik No"
        />
      )}
      {modal === 'edit' ? (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={
              form.isActive !== false && String(editingId) !== String(currentUserId)
            }
            disabled={String(editingId) === String(currentUserId)}
            onChange={(event) => onFieldChange('isActive', event.target.checked)}
          />
          Aktif kullanıcı
        </label>
      ) : null}
    </>
  )
}
