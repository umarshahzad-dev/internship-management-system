import { useMemo, useState } from 'react'
import { normalizeApiError } from '../../../lib/api'
import { employerEvaluationCriteria } from '../../evaluations'
import { submitEmployerEvaluation } from '../api/employer'

export function useEmployerEvaluationSubmission(token: string) {
  const [employerName, setEmployerName] = useState('')
  const [comments, setComments] = useState('')
  const [grades, setGrades] = useState<Record<string, string>>({})
  const [submitState, setSubmitState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [submitError, setSubmitError] = useState('')
  const [signedAt, setSignedAt] = useState<string | null>(null)

  const complete = useMemo(
    () => employerEvaluationCriteria.every(([key]) => Boolean(grades[key])),
    [grades],
  )

  async function submit() {
    setSubmitState('loading')
    try {
      const response = await submitEmployerEvaluation({
        token,
        employerName: employerName.trim(),
        grades,
        comments: comments || null,
      })
      setSignedAt(
        response.employerLogsApprovedAt ?? response.submittedAt ?? new Date().toISOString(),
      )
      setSubmitState('success')
    } catch (error) {
      setSubmitError(normalizeApiError(error).message)
      setSubmitState('error')
    }
  }

  function changeGrade(key: string, value: string) {
    setGrades({ ...grades, [key]: value })
  }

  return {
    employerName,
    setEmployerName,
    comments,
    setComments,
    grades,
    changeGrade,
    submitState,
    submitError,
    signedAt,
    complete,
    submit,
  }
}
