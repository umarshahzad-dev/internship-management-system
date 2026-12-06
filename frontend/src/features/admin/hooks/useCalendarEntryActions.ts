import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useToast } from '../../../components/ui'
import { deleteCalendarEntry, saveCalendarEntry, type CalendarRow } from '../api/calendar'

type CalendarEntryType = 'term' | 'holiday'

export function useCalendarEntryActions() {
  const client = useQueryClient()
  const { addToast } = useToast()
  const [termModal, setTermModal] = useState(false)
  const [holidayModal, setHolidayModal] = useState(false)
  const [termEditing, setTermEditing] = useState<CalendarRow | null>(null)
  const [holidayEditing, setHolidayEditing] = useState<CalendarRow | null>(null)
  const [deleting, setDeleting] = useState<{ id: string; type: CalendarEntryType } | null>(null)

  const save = useMutation({
    mutationFn: (payload: CalendarRow) => saveCalendarEntry(payload, holidayEditing, termEditing),
    onSuccess: async () => {
      setTermModal(false)
      setHolidayModal(false)
      setTermEditing(null)
      setHolidayEditing(null)
      addToast({ variant: 'success', title: 'Kayıt kaydedildi' })
      await client.invalidateQueries({ queryKey: ['calendar'] })
    },
    onError: (error: Error) => addToast({ variant: 'error', title: 'Kayıt kaydedilemedi', message: error.message }),
  })

  const remove = useMutation({
    mutationFn: ({ id, type }: { id: string; type: CalendarEntryType }) => deleteCalendarEntry(id, type),
    onSuccess: async (_, variables) => {
      setDeleting(null)
      addToast({ variant: 'success', title: variables.type === 'term' ? 'Dönem silindi' : 'Tatil silindi' })
      await client.invalidateQueries({ queryKey: ['calendar'] })
    },
    onError: (error: Error) => addToast({ variant: 'error', title: 'Silme işlemi başarısız', message: error.message }),
  })

  return {
    termModal,
    holidayModal,
    termEditing,
    holidayEditing,
    deleting,
    savePending: save.isPending,
    removePending: remove.isPending,
    openTerm: (row?: CalendarRow) => { setTermEditing(row ?? null); setTermModal(true) },
    closeTerm: () => setTermModal(false),
    openHoliday: (row?: CalendarRow) => { setHolidayEditing(row ?? null); setHolidayModal(true) },
    closeHoliday: () => setHolidayModal(false),
    requestDelete: (id: string, type: CalendarEntryType) => setDeleting({ id, type }),
    cancelDelete: () => setDeleting(null),
    save: (payload: CalendarRow) => void save.mutateAsync(payload),
    remove: () => deleting ? void remove.mutateAsync(deleting) : undefined,
  }
}
