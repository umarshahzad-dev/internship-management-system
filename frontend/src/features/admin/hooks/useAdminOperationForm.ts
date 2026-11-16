import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useToast } from '../../../components/ui'
import { normalizeApiError } from '../../../lib/api'
import {
  createAdminOperation,
  fetchAdminUser,
  updateAdminOperation,
  type AdminOperationRow,
  type AdminOperationsMode,
} from '../api/operations'
import {
  buildAdminDepartmentPayload,
  buildAdminUserCreatePayload,
  buildAdminUserUpdatePayload,
} from '../model/admin-operations-payload'
import {
  getAdminOperationRequiredFields,
  validateTurkishIdentityNumber,
  type AdminOperationsModal,
} from '../model/admin-operations-validation'

const blankUser = {
  email: '',
  role: 'STUDENT',
  firstName: '',
  lastName: '',
  studentNumber: '',
  departmentId: '',
  tcKimlik: '',
}

export function useAdminOperationForm(mode: AdminOperationsMode) {
  const isUsers = mode === 'users'
  const client = useQueryClient()
  const { addToast } = useToast()
  const [modal, setModal] = useState<AdminOperationsModal>(null)
  const [editing, setEditing] = useState<AdminOperationRow | null>(null)
  const [form, setForm] = useState<AdminOperationRow>(
    isUsers
      ? { ...blankUser }
      : { name: '', facultyName: '', minInternshipDays: 20, maxInternshipDays: 60 },
  )
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const role = String(form.role ?? 'STUDENT')
  const requiredFields = getAdminOperationRequiredFields(mode, role, modal)

  const validate = () => {
    const next = Object.fromEntries(
      requiredFields
        .filter((key) => !String(form[key] ?? '').trim())
        .map((key) => [key, 'Bu alan zorunludur']),
    ) as Record<string, string>

    if (isUsers && form.tcKimlik) {
      const identityError = validateTurkishIdentityNumber(form.tcKimlik)
      if (identityError) next.tcKimlik = identityError
    }

    setFieldErrors(next)
    return Object.keys(next).length === 0
  }

  const formValid = requiredFields.every((key) => String(form[key] ?? '').trim().length > 0)

  const save = useMutation({
    mutationFn: async (): Promise<unknown> => {
      setError('')
      if (!validate()) throw new Error('Lütfen zorunlu alanları doldurun.')

      if (modal === 'edit') {
        const payload = isUsers
          ? buildAdminUserUpdatePayload(form)
          : buildAdminDepartmentPayload(form)
        return updateAdminOperation(mode, String(editing?.id), payload)
      }

      const payload = isUsers
        ? buildAdminUserCreatePayload(form, role)
        : buildAdminDepartmentPayload(form)
      return createAdminOperation(mode, payload)
    },
    onSuccess: async () => {
      setModal(null)
      setEditing(null)
      setError('')
      setFieldErrors({})
      addToast({ variant: 'success', title: 'Kayıt başarıyla kaydedildi' })
      await client.invalidateQueries({ queryKey: [mode] })
      if (!isUsers) await client.invalidateQueries({ queryKey: ['departments'] })
    },
    onError: (err) => {
      const message = normalizeApiError(err).message
      setError(message)
      addToast({ variant: 'error', title: 'İşlem Başarısız', message })
    },
  })

  const openCreate = () => {
    setEditing(null)
    setForm(isUsers ? { ...blankUser } : { name: '', facultyName: '' })
    setError('')
    setFieldErrors({})
    setModal('create')
  }

  const openImport = () => {
    setError('')
    setModal('import')
  }

  const openEdit = async (row: AdminOperationRow) => {
    setEditing(row)
    setForm(
      isUsers
        ? {
            email: row.email ?? '',
            role: row.role ?? 'STUDENT',
            firstName: row.firstName ?? '',
            lastName: row.lastName ?? '',
            studentNumber: row.studentNumber ?? '',
            tcKimlik: row.tcKimlik ?? '',
            departmentId: row.departmentId ?? '',
            isActive: row.isActive !== false,
          }
        : {
            name: row.name ?? '',
            facultyName: row.facultyName ?? '',
            minInternshipDays: row.minInternshipDays ?? 20,
            maxInternshipDays: row.maxInternshipDays ?? 60,
          },
    )
    setError('')
    setFieldErrors({})
    setModal('edit')

    if (isUsers && row.id) {
      try {
        const user = await fetchAdminUser(String(row.id))
        setForm((current) => ({ ...current, ...user, tcKimlik: user.tcKimlik ?? '' }))
      } catch {
        // Keep the list projection if the detail request is unavailable.
      }
    }
  }

  const setField = (key: string, value: unknown) => {
    setForm((current) => ({ ...current, [key]: value }))
    setFieldErrors((current) => {
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  return {
    modal,
    setModal,
    editing,
    form,
    setError,
    error,
    fieldErrors,
    formValid,
    save,
    openCreate,
    openImport,
    openEdit,
    setField,
  }
}
