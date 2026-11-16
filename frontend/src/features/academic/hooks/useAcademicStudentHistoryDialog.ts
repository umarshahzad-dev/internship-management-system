import { useState } from 'react'
import { useAcademicStudentHistory } from './useAcademicStudents'

export function useAcademicStudentHistoryDialog() {
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null)
  const historyQuery = useAcademicStudentHistory(selectedStudentId)

  const openHistory = (studentId: string) => setSelectedStudentId(studentId)
  const closeHistory = () => setSelectedStudentId(null)

  return {
    isOpen: Boolean(selectedStudentId),
    historyQuery,
    openHistory,
    closeHistory,
  }
}
