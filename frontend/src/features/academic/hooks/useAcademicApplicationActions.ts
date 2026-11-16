import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { approveApplication, rejectApplication, requestApplicationRevision } from '../api'
import { useToast } from '../../../components/ui/useToast'

type ReasonAction = 'REJECT' | 'REVISION'

export function useAcademicApplicationActions(onClearSelection: () => void) {
  const queryClient = useQueryClient()
  const { addToast } = useToast()

  const [reasonModal, setReasonModal] = useState<{
    open: boolean
    type: ReasonAction
    appId: string | null
  }>({ open: false, type: 'REJECT', appId: null })
  const [reasonText, setReasonText] = useState('')
  const [reasonError, setReasonError] = useState<string | null>(null)

  const approveMutation = useMutation({
    mutationFn: approveApplication,
    onSuccess: () => {
      addToast({ title: 'Başvuru onaylandı', message: 'Staj SGK işlem kuyruğuna aktarıldı.', variant: 'success' })
      void queryClient.invalidateQueries({ queryKey: ['academic'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      onClearSelection()
    },
    onError: (err: any) => {
      addToast({ title: 'İşlem Başarısız', message: err.message || 'Onay verilirken hata oluştu.', variant: 'error' })
    },
  })

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      rejectApplication(id, reason),
    onSuccess: () => {
      addToast({ title: 'Başvuru reddedildi', message: 'Gerekçe öğrenciye bildirildi.', variant: 'success' })
      void queryClient.invalidateQueries({ queryKey: ['academic'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      setReasonModal({ open: false, type: 'REJECT', appId: null })
      setReasonText('')
      onClearSelection()
    },
    onError: (err: any) => {
      addToast({ title: 'İşlem Başarısız', message: err.message || 'Hata oluştu.', variant: 'error' })
    },
  })

  const revisionMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      requestApplicationRevision(id, reason),
    onSuccess: () => {
      addToast({ title: 'Düzeltme talep edildi', message: 'Öğrencinin başvuru taslağı düzenlemeye açıldı.', variant: 'success' })
      void queryClient.invalidateQueries({ queryKey: ['academic'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      setReasonModal({ open: false, type: 'REVISION', appId: null })
      setReasonText('')
      onClearSelection()
    },
    onError: (err: any) => {
      addToast({ title: 'İşlem Başarısız', message: err.message || 'Hata oluştu.', variant: 'error' })
    },
  })

  const openReasonModal = (type: ReasonAction, appId: string) => {
    setReasonModal({ open: true, type, appId })
    setReasonText('')
    setReasonError(null)
  }

  const closeReasonModal = () => {
    setReasonModal({ open: false, type: 'REJECT', appId: null })
  }

  const handleReasonChange = (reason: string) => {
    setReasonText(reason)
    if (reasonError) setReasonError(null)
  }

  const handleReasonSubmit = () => {
    if (reasonText.trim().length < 10) {
      setReasonError('Lütfen en az 10 karakterlik açıklayıcı bir gerekçe giriniz.')
      return
    }
    setReasonError(null)
    if (!reasonModal.appId) return

    if (reasonModal.type === 'REJECT') {
      rejectMutation.mutate({ id: reasonModal.appId, reason: reasonText.trim() })
    } else {
      revisionMutation.mutate({ id: reasonModal.appId, reason: reasonText.trim() })
    }
  }

  return {
    reasonModal,
    reasonText,
    reasonError,
    openReasonModal,
    closeReasonModal,
    handleReasonChange,
    handleReasonSubmit,
    approveMutation,
    rejectMutation,
    revisionMutation,
  }
}
