import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useToast } from '../../../components/ui'
import { normalizeApiError } from '../../../lib/api'
import {
  createStudentDailyLog,
  submitStudentLogbook,
  updateStudentDailyLog,
} from '../api/logbook'
import type { ExpectedWorkingDay } from '../types'

interface UseStudentLogbookActionsOptions {
  internshipId: string
  currentDay?: ExpectedWorkingDay
  department: string
  content: string
  selectedFile: File | null
  setSelectedFile: (file: File | null) => void
  refetch: () => Promise<unknown>
  onSubmitted?: () => void
  setShowSubmitConfirm: (show: boolean) => void
}

export function useStudentLogbookActions({
  internshipId,
  currentDay,
  department,
  content,
  selectedFile,
  setSelectedFile,
  refetch,
  onSubmitted,
  setShowSubmitConfirm,
}: UseStudentLogbookActionsOptions) {
  const { addToast } = useToast()
  const queryClient = useQueryClient()

  const saveLogMutation = useMutation({
    mutationFn: async () => {
      if (!currentDay) return

      const formData = new FormData()
      formData.append('date', currentDay.date)
      if (department.trim()) {
        formData.append('department', department.trim())
      }
      formData.append('content', content.trim())

      if (selectedFile) {
        if (selectedFile.size > 5 * 1024 * 1024) {
          throw new Error('Dosya boyutu en fazla 5MB olabilir.')
        }
        formData.append('file', selectedFile)
      }

      if (currentDay.id) {
        await updateStudentDailyLog(currentDay.id, formData)
      } else {
        await createStudentDailyLog(internshipId, formData)
      }
    },
    onSuccess: async () => {
      addToast({ variant: 'success', title: 'Günlük başarıyla kaydedildi.' })
      setSelectedFile(null)
      await refetch()
      void queryClient.invalidateQueries({ queryKey: ['student', 'internship', internshipId] })
    },
    onError: (err: { message?: string } | Error) => {
      addToast({ variant: 'error', title: err.message || 'Günlük kaydedilemedi.' })
    },
  })

  const submitLogbookMutation = useMutation({
    mutationFn: async () => submitStudentLogbook(internshipId),
    onSuccess: () => {
      addToast({ variant: 'success', title: 'Staj defteriniz komisyona başarıyla teslim edildi!' })
      setShowSubmitConfirm(false)
      void queryClient.invalidateQueries({ queryKey: ['student'] })
      if (onSubmitted) onSubmitted()
    },
    onError: (err: unknown) => {
      const normalized = normalizeApiError(err)
      if (normalized.code === 'LOGBOOK_SUBMITTED_PDF_GENERATION_FAILED') {
        setShowSubmitConfirm(false)
        void queryClient.invalidateQueries({ queryKey: ['student'] })
        if (onSubmitted) onSubmitted()
        addToast({
          variant: 'error',
          title:
            normalized.message ||
            'Staj defteri teslim edildi ancak PDF önizlemesi şu anda oluşturulamadı.',
        })
        return
      }
      const fallbackMessage =
        err && typeof err === 'object' && 'message' in err && typeof err.message === 'string'
          ? err.message
          : normalized.message
      addToast({ variant: 'error', title: fallbackMessage || 'Defter teslim edilemedi.' })
    },
  })

  return { saveLogMutation, submitLogbookMutation }
}
