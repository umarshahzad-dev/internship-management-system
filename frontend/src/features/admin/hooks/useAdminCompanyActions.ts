import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useToast } from '../../../components/ui'
import { normalizeApiError } from '../../../lib/api'
import { activateCompany, deactivateCompany, verifyCompany } from '../api/crud'
import type { AdminCrudDomain } from '../crud-config'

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

  const confirm = (deleting: string | null) => {
    if (!deleting) return
    const [action, id] = deleting.split(':')
    if (action === 'verify') void verify.mutateAsync(id)
    else if (action === 'deactivate') void deactivate.mutateAsync(id)
    else if (action === 'activate') void activate.mutateAsync(id)
    else clearConfirmation()
  }

  return {
    confirm,
    isVerifying: verify.isPending,
    isActivating: activate.isPending,
    isDeactivating: deactivate.isPending,
  }
}
