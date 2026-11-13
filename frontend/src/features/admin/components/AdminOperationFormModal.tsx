import { Button, Input, Modal, Select } from '../../../components/ui'
import ktunData from '../../../data/ktun-departments.json'
import { DepartmentSelect } from '../../departments/components/DepartmentSelect'

type FormValues = Record<string, unknown>
type FormErrors = Record<string, string>
type OperationMode = 'users' | 'departments'
type ModalMode = 'create' | 'edit'
type Option = { value: string; label: string }

interface AdminOperationFormModalProps {
  mode: OperationMode
  modal: ModalMode | null
  form: FormValues
  fieldErrors: FormErrors
  error: string
  roles: Option[]
  currentUserId?: string
  editingId?: string
  formValid: boolean
  isSaving: boolean
  onFieldChange: (key: string, value: unknown) => void
  onClose: () => void
  onSave: () => void
}

export function AdminOperationFormModal({
  mode,
  modal,
  form,
  fieldErrors,
  error,
  roles,
  currentUserId,
  editingId,
  formValid,
  isSaving,
  onFieldChange,
  onClose,
  onSave,
}: AdminOperationFormModalProps) {
  const isUsers = mode === 'users'
  const role = String(form.role ?? 'STUDENT')
  const availableDepartments =
    ktunData.find((item) => item.faculty === form.facultyName)?.departments ?? []

  return (
    <Modal
      open={modal === 'create' || modal === 'edit'}
      title={
        modal === 'edit'
          ? 'Kaydı düzenle'
          : isUsers
            ? 'Yeni Kullanıcı Ekle'
            : 'Yeni Bölüm Ekle'
      }
      onClose={onClose}
    >
      <div className="grid gap-3">
        {isUsers ? (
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
                  onChange={(event) =>
                    onFieldChange('studentNumber', event.target.value)
                  }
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
                  helperText={
                    modal === 'edit'
                      ? 'TC Kimlik numarası değiştirilemez'
                      : undefined
                  }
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
                helperText={
                  modal === 'edit'
                    ? 'TC Kimlik numarası değiştirilemez'
                    : undefined
                }
                placeholder="11 haneli T.C. Kimlik No"
              />
            )}
            {modal === 'edit' ? (
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={
                    form.isActive !== false &&
                    String(editingId) !== String(currentUserId)
                  }
                  disabled={String(editingId) === String(currentUserId)}
                  onChange={(event) =>
                    onFieldChange('isActive', event.target.checked)
                  }
                />
                Aktif kullanıcı
              </label>
            ) : null}
          </>
        ) : (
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
                ...ktunData.map((item) => ({
                  value: item.faculty,
                  label: item.faculty,
                })),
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
        )}
        {error ? (
          <p
            id="form-error-msg"
            className="whitespace-pre-line rounded bg-red-50 p-2 text-sm text-red-700"
            role="alert"
          >
            {error}
          </p>
        ) : null}
        <Button loading={isSaving} disabled={!formValid || isSaving} onClick={onSave}>
          Kaydet
        </Button>
      </div>
    </Modal>
  )
}
