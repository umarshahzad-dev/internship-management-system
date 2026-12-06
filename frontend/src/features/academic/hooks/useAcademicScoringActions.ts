import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { invalidateDomainQueries } from '../../../lib/mutation-invalidation'
import { queryClient } from '../../../lib/query-client'
import { queryKeys } from '../../../lib/query-keys'
import { submitAcademicScore } from '../api/scoring'

export function useAcademicScoringActions(internshipId: string) {
  const [logQuality, setLogQuality] = useState('')
  const [reportQuality, setReportQuality] = useState('')
  const mutation = useMutation({
    mutationFn: () =>
      submitAcademicScore(internshipId, Number(logQuality), Number(reportQuality)),
    onSuccess: () =>
      invalidateDomainQueries(queryClient, [
        queryKeys.internships.detail(internshipId),
        ['grades', internshipId],
      ]),
  })

  return {
    logQuality,
    setLogQuality,
    reportQuality,
    setReportQuality,
    mutation,
  }
}
