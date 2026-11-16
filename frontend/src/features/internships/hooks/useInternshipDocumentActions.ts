import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { normalizeApiError } from '../../../lib/api'
import { queryKeys } from '../../../lib/query-keys'
import {
  reviewApplicationDocument,
  uploadInternshipDocument,
} from '../api/documents'

type DocumentReviewInput = {
  documentId: string
  decision: 'accept' | 'reject'
  rejectionReason?: string
}

export function useInternshipDocumentActions(internshipId: string | undefined) {
  const queryClient = useQueryClient()
  const [documentTypeId, setDocumentTypeId] = useState('')
  const [rejectingId, setRejectingId] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const [reviewError, setReviewError] = useState<string | null>(null)
  const [reviewMessage, setReviewMessage] = useState<string | null>(null)
  const documentsQueryKey = [...queryKeys.internships.detail(internshipId ?? ''), 'documents']

  const review = useMutation({
    mutationFn: ({
      documentId,
      decision,
      rejectionReason,
    }: DocumentReviewInput) =>
      reviewApplicationDocument(documentId, decision, rejectionReason),
    onSuccess: (_response, variables) => {
      setRejectingId(null)
      setReason('')
      setReviewError(null)
      setReviewMessage(variables.decision === 'accept' ? 'Belge kabul edildi.' : 'Belge reddedildi.')
      void queryClient.invalidateQueries({ queryKey: documentsQueryKey })
      void queryClient.invalidateQueries({ queryKey: queryKeys.documentTypes.all })
    },
    onError: (error) => {
      setReviewMessage(null)
      setReviewError((error as { message?: string }).message ?? normalizeApiError(error).message)
    },
  })

  async function upload(file: File) {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('documentTypeId', documentTypeId)
    await uploadInternshipDocument(String(internshipId), formData)
    await queryClient.invalidateQueries({ queryKey: documentsQueryKey })
  }

  function acceptDocument(documentId: string) {
    setReviewError(null)
    setReviewMessage(null)
    review.mutate({ documentId, decision: 'accept' })
  }

  function startDocumentRejection(documentId: string) {
    setReviewError(null)
    setReviewMessage(null)
    setRejectingId(documentId)
    setReason('')
  }

  function cancelRejection() {
    if (!review.isPending) {
      setRejectingId(null)
      setReason('')
    }
  }

  function confirmRejection() {
    if (rejectingId && reason.trim()) {
      review.mutate({
        documentId: rejectingId,
        decision: 'reject',
        rejectionReason: reason.trim(),
      })
    }
  }

  return {
    documentTypeId,
    setDocumentTypeId,
    reviewError,
    reviewMessage,
    reviewPending: review.isPending,
    reviewVariables: review.variables,
    rejectingId,
    reason,
    setReason,
    upload,
    acceptDocument,
    startDocumentRejection,
    cancelRejection,
    confirmRejection,
  }
}
