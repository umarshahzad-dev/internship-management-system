import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useToast } from '../../../components/ui'
import { normalizeApiError } from '../../../lib/api'
import {
  fetchStudentInternshipDocument,
  resendStudentEmployerLink,
  withdrawStudentInternship,
} from '../api/internship-detail'

export function useStudentInternshipDetailActions(
  id: string | undefined,
  refetch: () => unknown,
  closeWithdrawConfirmation: () => void,
) {
  const navigate = useNavigate()
  const { addToast } = useToast()
  const queryClient = useQueryClient()

  const withdrawMutation = useMutation({
    mutationFn: async () => {
      if (!id) return
      await withdrawStudentInternship(id)
    },
    onSuccess: () => {
      addToast({ variant: 'success', title: 'Staj başvurunuz başarıyla geri çekildi.' })
      closeWithdrawConfirmation()
      void queryClient.invalidateQueries({ queryKey: ['student'] })
      navigate('/student/dashboard')
    },
    onError: (err: { message?: string } | Error) => {
      addToast({ variant: 'error', title: err.message || 'Başvuru geri çekilemedi.' })
    },
  })

  const resendLinkMutation = useMutation({
    mutationFn: async () => {
      if (!id) return
      await resendStudentEmployerLink(id)
    },
    onSuccess: () => {
      addToast({
        variant: 'success',
        title: 'İşveren değerlendirme bağlantısı başarıyla tekrar gönderildi.',
      })
      void refetch()
    },
    onError: (err: { message?: string } | Error) => {
      addToast({ variant: 'error', title: err.message || 'Bağlantı yenilenemedi.' })
    },
  })

  const downloadPdf = async (endpoint: string, defaultFilename: string) => {
    try {
      const blob = await fetchStudentInternshipDocument(endpoint)
      const url = window.URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', defaultFilename)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (err: unknown) {
      addToast({
        variant: 'error',
        title: 'Belge indirilemedi',
        message: normalizeApiError(err).message,
      })
    }
  }

  return { withdrawMutation, resendLinkMutation, downloadPdf }
}
