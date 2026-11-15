import { useMutation, useQueryClient } from '@tanstack/react-query'
import { normalizeApiError } from '../../../lib/api'
import { useToast } from '../../../components/ui'
import { deleteAdminDepartment, updateAdminUserActiveStatus } from '../api/operations'
import type { AdminOperationRow } from '../api/operations'

export function useAdminOperationActions(clearDepartmentConfirmation: () => void) {
  const client = useQueryClient()
  const { addToast } = useToast()

  const deleteDepartment = useMutation({
    mutationFn: deleteAdminDepartment,
    onSuccess: async () => {
      clearDepartmentConfirmation()
      addToast({ variant: 'success', title: 'Bölüm silindi', message: 'Bölüm başarıyla silindi.' })
      await client.invalidateQueries({ queryKey: ['departments'] })
    },
    onError: (err) => {
      const msg = normalizeApiError(err).message
      addToast({ variant: 'error', title: 'Bölüm Silinemedi', message: msg })
    },
  })

  const toggleUserActive = async (row: AdminOperationRow, currentUserId?: string) => {
    if (String(row.id) === String(currentUserId)) return
    const nextActive = row.isActive === false
    try {
      await updateAdminUserActiveStatus(String(row.id), nextActive)
      addToast({ variant: 'success', title: nextActive ? 'Kullanıcı aktifleştirildi' : 'Kullanıcı pasife alındı' })
      await client.invalidateQueries({ queryKey: ['users'] })
    } catch (err) {
      addToast({ variant: 'error', title: 'Durum güncellenemedi', message: normalizeApiError(err).message })
    }
  }

  return { deleteDepartment, toggleUserActive }
}
