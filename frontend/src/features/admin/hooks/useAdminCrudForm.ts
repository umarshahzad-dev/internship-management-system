import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { normalizeApiError } from '../../../lib/api'
import { useToast } from '../../../components/ui'
import { buildAdminCrudPayload } from '../admin-crud-payload'
import { adminCrudConfigs, type AdminCrudDomain, type AdminCrudRow } from '../crud-config'
import { createAdminRecord, updateAdminRecord } from '../api/crud'

export function useAdminCrudForm(domain: AdminCrudDomain) {
  const config = adminCrudConfigs[domain]
  const client = useQueryClient()
  const { addToast } = useToast()
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<AdminCrudRow | null>(null)
  const [values, setValues] = useState<AdminCrudRow>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)

  const required =
    domain === 'companies'
      ? ['name', 'taxNumber']
      : domain === 'document-types'
      ? ['name', 'source']
      : domain === 'calendars'
      ? ['termName', 'applicationStart', 'applicationEnd', 'internshipStart', 'internshipEnd']
      : ['holidayDate', 'name']

  const validate = () => {
    const next = Object.fromEntries(
      required
        .filter((key) => !String(values[key] ?? '').trim())
        .map((key) => [key, 'Bu alan zorunludur']),
    ) as Record<string, string>
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const save = useMutation({
    mutationFn: async () => {
      setFormError(null)
      if (!validate()) {
        throw new Error('Lütfen zorunlu alanları kontrol ediniz.')
      }
      const payload = buildAdminCrudPayload(domain, values)

      return editing
        ? updateAdminRecord(config.endpoint, String(editing.id), payload)
        : createAdminRecord(config.endpoint, payload)
    },
    onSuccess: async () => {
      setModal(false)
      setEditing(null)
      setFormError(null)
      addToast({ variant: 'success', title: 'Başarılı', message: 'Kayıt başarıyla kaydedildi.' })
      await client.invalidateQueries({ queryKey: [domain] })
    },
    onError: (err) => {
      const msg = normalizeApiError(err).message
      setFormError(msg)
      addToast({ variant: 'error', title: 'Kaydetme Hatası', message: msg })
    },
  })

  const open = (row?: AdminCrudRow) => {
    setEditing(row ?? null)
    setValues(Object.fromEntries(config.fields.map((field) => [field.key, row?.[field.key] ?? ''])))
    setErrors({})
    setFormError(null)
    setModal(true)
  }

  const close = () => setModal(false)

  const changeField = (key: string, value: unknown) => {
    setValues({ ...values, [key]: value })
    setErrors({ ...errors, [key]: '' })
  }

  const changeCheckbox = (key: string, value: boolean) => setValues({ ...values, [key]: value })

  return {
    modal,
    editing,
    values,
    errors,
    formError,
    save,
    open,
    close,
    changeField,
    changeCheckbox,
  }
}
