import { useMutation, useQueryClient } from '@tanstack/react-query'
import { normalizeApiError } from '../../../lib/api'
import { useToast } from '../../../components/ui'
import { updateAcademicProfile } from '../api'
import type { AcademicProfileData } from '../api'

export function useAcademicProfileActions(
  profile: AcademicProfileData | undefined,
  phone: string,
  address: string,
) {
  const { addToast } = useToast()
  const queryClient = useQueryClient()

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload: { phone?: string; address?: string } = {}
      if (phone.trim() !== (profile?.phone || '')) payload.phone = phone.trim()
      if (address.trim() !== (profile?.address || '')) payload.address = address.trim()
      return updateAcademicProfile(payload)
    },
    onSuccess: async () => {
      addToast({
        variant: 'success',
        title: 'Başarılı',
        message: 'İletişim bilgileriniz güncellendi.',
      })
      await queryClient.invalidateQueries({ queryKey: ['academic', 'profile'] })
    },
    onError: (err) => {
      addToast({
        variant: 'error',
        title: 'Güncelleme Hatası',
        message: normalizeApiError(err).message,
      })
    },
  })

  return { saveMutation }
}
