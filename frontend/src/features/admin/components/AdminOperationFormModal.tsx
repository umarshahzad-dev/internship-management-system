import { Button, Modal } from '../../../components/ui'
import { AdminDepartmentFormFields } from './AdminDepartmentFormFields'
import { AdminUserFormFields } from './AdminUserFormFields'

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
          <AdminUserFormFields
            modal={modal}
            form={form}
            fieldErrors={fieldErrors}
            roles={roles}
            currentUserId={currentUserId}
            editingId={editingId}
            onFieldChange={onFieldChange}
          />
        ) : (
          <AdminDepartmentFormFields
            form={form}
            fieldErrors={fieldErrors}
            onFieldChange={onFieldChange}
          />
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
