import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useToast } from '../../../components/ui'
import {
  createStudentApplicationDraft,
  deleteStudentApplicationDocument,
  saveStudentApplicationDraft,
  submitStudentApplication,
  uploadStudentApplicationDocument,
} from '../api/application'
import {
  buildFilledStudentApplicationDraftPayload,
  buildStudentApplicationDraftPayload,
} from '../model/application-payload'
import { extractApplicationErrorMessage } from '../model/application-error'

interface UseStudentApplicationActionsOptions {
  internshipId: string | null
  setInternshipId: (id: string) => void
  buildDraftPayload: () => ReturnType<typeof buildStudentApplicationDraftPayload>
  buildFilledDraftPayload: () => ReturnType<typeof buildFilledStudentApplicationDraftPayload>
  setSubmitError: (error: string | null) => void
}

export function useStudentApplicationActions({
  internshipId,
  setInternshipId,
  buildDraftPayload,
  buildFilledDraftPayload,
  setSubmitError,
}: UseStudentApplicationActionsOptions) {
  const navigate = useNavigate()
  const { addToast } = useToast()
  const queryClient = useQueryClient()

  const saveDraftMutation = useMutation({
    mutationFn: async () => {
      setSubmitError(null)
      return saveStudentApplicationDraft(internshipId, buildFilledDraftPayload())
    },
    onSuccess: (data) => {
      setSubmitError(null)
      setInternshipId(data.id)
      void queryClient.invalidateQueries({ queryKey: ['student'] })
      addToast({ variant: 'success', title: 'Başvuru taslağı kaydedildi.' })
    },
    onError: (err: unknown) => {
      const msg = extractApplicationErrorMessage(err, 'Taslak kaydedilemedi.')
      setSubmitError(msg)
      addToast({ variant: 'error', title: msg })
    },
  })

  const submitApplicationMutation = useMutation({
    mutationFn: async () => {
      setSubmitError(null)
      let activeId = internshipId
      if (!activeId) {
        const draft = await createStudentApplicationDraft(buildDraftPayload())
        activeId = draft.id
        setInternshipId(activeId)
      }
      return submitStudentApplication(activeId)
    },
    onSuccess: () => {
      setSubmitError(null)
      addToast({ variant: 'success', title: 'Staj başvurunuz başarıyla komisyona iletildi!' })
      void queryClient.invalidateQueries({ queryKey: ['student'] })
      navigate('/student/dashboard')
    },
    onError: (err: unknown) => {
      const msg = extractApplicationErrorMessage(err, 'Başvuru tamamlanamadı.')
      setSubmitError(msg)
      addToast({ variant: 'error', title: msg })
    },
  })

  const uploadDocMutation = useMutation({
    mutationFn: async ({ docTypeId, file }: { docTypeId: string; file: File }) => {
      setSubmitError(null)
      let activeId = internshipId
      if (!activeId) {
        const draft = await createStudentApplicationDraft(buildDraftPayload())
        activeId = draft.id
        setInternshipId(activeId)
      }
      return uploadStudentApplicationDocument(activeId, docTypeId, file)
    },
    onSuccess: () => {
      setSubmitError(null)
      addToast({ variant: 'success', title: 'Belge başarıyla yüklendi.' })
      void queryClient.invalidateQueries({ queryKey: ['student', 'internship', internshipId] })
    },
    onError: (err: unknown) => {
      const msg = extractApplicationErrorMessage(err, 'Belge yüklenemedi.')
      setSubmitError(msg)
      addToast({ variant: 'error', title: msg })
    },
  })

  const deleteDocMutation = useMutation({
    mutationFn: async (docId: string) => {
      if (!internshipId) return
      await deleteStudentApplicationDocument(internshipId, docId)
    },
    onSuccess: () => {
      addToast({ variant: 'success', title: 'Belge silindi.' })
      void queryClient.invalidateQueries({ queryKey: ['student', 'internship', internshipId] })
    },
    onError: (err: { message?: string } | Error) => {
      addToast({ variant: 'error', title: err.message || 'Belge silinemedi.' })
    },
  })

  return {
    saveDraftMutation,
    submitApplicationMutation,
    uploadDocMutation,
    deleteDocMutation,
  }
}
