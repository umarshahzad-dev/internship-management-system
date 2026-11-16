import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useToast } from '../../../components/ui'
import { normalizeApiError } from '../../../lib/api'
import {
  removeSystemConfigOverride,
  saveSystemConfig,
  type SystemConfig,
} from '../api/system-configs'
import { validateSystemConfigValue } from '../model/system-config-validation'

export function useSystemConfigActions(departmentId: string, rows: SystemConfig[]) {
  const client = useQueryClient()
  const { addToast } = useToast()
  const [editing, setEditing] = useState<SystemConfig | null>(null)
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const [maintenance, setMaintenance] = useState<boolean | null>(null)

  const update = useMutation({
    mutationFn: async ({ config, next }: { config: SystemConfig; next: string }) =>
      saveSystemConfig(departmentId, config.key, next),
    onSuccess: async () => {
      setEditing(null)
      setError('')
      addToast({
        variant: 'success',
        title: 'Başarılı',
        message: 'Ayar güncellendi.',
      })
      await client.invalidateQueries({ queryKey: ['system-configs'] })
    },
    onError: (err) => {
      const message = normalizeApiError(err).message
      setError(message)
      addToast({ variant: 'error', title: 'Hata', message })
    },
  })

  const removeOverride = useMutation({
    mutationFn: (config: SystemConfig) =>
      removeSystemConfigOverride(departmentId, config.key),
    onSuccess: async () => {
      addToast({
        variant: 'success',
        title: 'Başarılı',
        message: 'Varsayılan ayara dönüldü.',
      })
      await client.invalidateQueries({ queryKey: ['system-configs'] })
    },
  })

  const open = (row: SystemConfig) => {
    setEditing(row)
    setValue(row.effectiveValue ?? row.value ?? row.globalValue ?? '')
    setError('')
  }

  const close = () => setEditing(null)

  const changeValue = (nextValue: string) => {
    setValue(nextValue)
    setError('')
  }

  const validationError = editing
    ? validateSystemConfigValue(editing.key, value, rows)
    : ''

  const save = () => {
    if (!editing) return

    const problem = validateSystemConfigValue(editing.key, value, rows)
    if (problem) {
      setError(problem)
      return
    }

    void update.mutateAsync({ config: editing, next: value })
  }

  const toggleMaintenance = (currentValue: string) => {
    setMaintenance((current) => !(current ?? currentValue === 'true'))
  }

  const cancelMaintenance = () => setMaintenance(null)

  const confirmMaintenance = () => {
    setMaintenance(null)
    const config = rows.find((row) => row.key === 'MAINTENANCE_MODE')
    if (config) {
      void update.mutateAsync({
        config,
        next: maintenance ? 'true' : 'false',
      })
    }
  }

  return {
    editing,
    value,
    error,
    maintenance,
    update,
    validationError,
    open,
    close,
    changeValue,
    save,
    remove: (config: SystemConfig) => void removeOverride.mutateAsync(config),
    toggleMaintenance,
    cancelMaintenance,
    confirmMaintenance,
  }
}
