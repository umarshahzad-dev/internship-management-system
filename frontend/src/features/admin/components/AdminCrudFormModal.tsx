import { Button, Input, Modal } from '../../../components/ui'
import type { AdminCrudField, AdminCrudRow } from '../crud-config'

interface AdminCrudFormModalProps {
  open: boolean
  title: string
  fields: AdminCrudField[]
  form: AdminCrudRow
  errors: Record<string, string>
  formError: string | null
  isSaving: boolean
  onClose: () => void
  onFieldChange: (key: string, value: unknown) => void
  onCheckboxChange: (key: string, value: boolean) => void
  onSave: () => void
}

export function AdminCrudFormModal({
  open,
  title,
  fields,
  form,
  errors,
  formError,
  isSaving,
  onClose,
  onFieldChange,
  onCheckboxChange,
  onSave,
}: AdminCrudFormModalProps) {
  return (
    <Modal open={open} title={title} onClose={onClose}>
      <div className="grid gap-3 sm:grid-cols-2">
        {fields.map((field) =>
          field.type === 'checkbox' ? (
            <label key={field.key} className="flex items-center gap-2 text-sm sm:col-span-2">
              <input
                type="checkbox"
                checked={Boolean(form[field.key])}
                onChange={(event) => onCheckboxChange(field.key, event.target.checked)}
              />
              {field.label}
            </label>
          ) : (
            <Input
              key={field.key}
              label={field.label}
              type={field.type}
              error={errors[field.key]}
              value={String(form[field.key] ?? '')}
              onChange={(event) => onFieldChange(field.key, event.target.value)}
            />
          ),
        )}
        {formError && (
          <div id="form-error-msg" className="sm:col-span-2 rounded-lg bg-red-50 p-3 text-xs text-red-700 font-medium whitespace-pre-line">
            {formError}
          </div>
        )}
      </div>
      <Button
        className="mt-4"
        loading={isSaving}
        disabled={isSaving}
        onClick={onSave}
      >
        Kaydet
      </Button>
    </Modal>
  )
}
