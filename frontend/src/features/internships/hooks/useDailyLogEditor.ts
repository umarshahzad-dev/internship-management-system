import { useState } from 'react'
import type { DailyLog } from '../internship.types'
import { useCreateDailyLog, useUpdateDailyLog } from '../internship.queries'

export function useDailyLogEditor(internshipId: string) {
  const [editingLogId, setEditingLogId] = useState<string | null>(null)
  const [logDate, setLogDate] = useState('')
  const [content, setContent] = useState('')
  const createLog = useCreateDailyLog(internshipId)
  const updateLog = useUpdateDailyLog(internshipId)

  const onEdit = (entry: DailyLog) => {
    setEditingLogId(entry.id)
    setLogDate(entry.logDate)
    setContent(entry.content)
  }

  const onSubmit = () => {
    if (editingLogId) {
      void updateLog.mutateAsync({ id: editingLogId, logDate, content }).then(() => {
        setEditingLogId(null)
        setLogDate('')
        setContent('')
      })
    } else {
      void createLog.mutateAsync({ logDate, content }).then(() => {
        setLogDate('')
        setContent('')
      })
    }
  }

  const onCancel = () => {
    setEditingLogId(null)
    setLogDate('')
    setContent('')
  }

  return {
    editingLogId,
    logDate,
    content,
    isSaving: createLog.isPending || updateLog.isPending,
    onEdit,
    onLogDateChange: setLogDate,
    onContentChange: setContent,
    onSubmit,
    onCancel,
  }
}
