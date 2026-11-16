import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useToast } from '../../../components/ui'
import { normalizeApiError } from '../../../lib/api'
import { activateCompany, deactivateCompany, verifyCompany } from '../api/crud'
import type { AdminCrudDomain } from '../crud-config'

export type AdminCrudConfirmation =
  | { type: 'delete'; id: string }
  | { type: 'verify'; id: string }
  | { type: 'activate'; id: string }
  | { type: 'deactivate'; id: string }

interface UseAdminCompanyActionsOptions {
  domain: AdminCrudDomain
  clearConfirmation: () => void
}

export function useAdminCompanyActions({ domain, clearConfirmation }: UseAdminCompanyActionsOptions) {
  const client = useQueryClient()
  const { addToast } = useToast()

  const showFailure = (error: unknown) => {
    addToast({ variant: 'error', title: 'İşlem Başarısız', message: normalizeApiError(error).message })
  }

  const deactivate = useMutation({
    mutationFn: deactivateCompany,
    onSuccess: async () => {
      clearConfirmation()
      addToast({ variant: 'success', title: 'Başarılı', message: 'Firma pasifleştirildi.' })
      await client.invalidateQueries({ queryKey: [domain] })
    },
    onError: showFailure,
  })

  const activate = useMutation({
    mutationFn: activateCompany,
    onSuccess: async () => {
      clearConfirmation()
      addToast({ variant: 'success', title: 'Başarılı', message: 'Firma aktifleştirildi.' })
      await client.invalidateQueries({ queryKey: [domain] })
    },
    onError: showFailure,
  })

  const verify = useMutation({
    mutationFn: verifyCompany,
    onSuccess: async () => {
      clearConfirmation()
      addToast({ variant: 'success', title: 'Başarılı', message: 'Firma doğrulandı.' })
      await client.invalidateQueries({ queryKey: [domain] })
    },
    onError: showFailure,
  })

  const confirm = (confirmation: AdminCrudConfirmation | null) => {
    if (!confirmation) return
    if (confirmation.type === 'verify') void verify.mutateAsync(confirmation.id)
    else if (confirmation.type === 'deactivate') void deactivate.mutateAsync(confirmation.id)
    else if (confirmation.type === 'activate') void activate.mutateAsync(confirmation.id)
    else clearConfirmation()
  }

  return {
    confirm,
    isVerifying: verify.isPending,
    isActivating: activate.isPending,
    isDeactivating: deactivate.isPending,
  }
}
