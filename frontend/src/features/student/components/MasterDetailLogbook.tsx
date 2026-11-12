import { useState, useRef, useMemo, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, Send } from 'lucide-react'
import {
  createStudentDailyLog,
  fetchStudentExpectedWorkingDays,
  submitStudentLogbook,
  updateStudentDailyLog,
} from '../api/logbook'
import { useToast } from '../../../components/ui'
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog'
import type { ExpectedWorkingDay } from '../types'
import { groupLogbookDaysByWeek } from '../model/logbook-weeks'
import { StudentLogbookAccordionView } from './StudentLogbookAccordionView'
import { StudentLogbookWeekNavigation } from './StudentLogbookWeekNavigation'
import { StudentLogbookDayEditor } from './StudentLogbookDayEditor'

interface MasterDetailLogbookProps {
  internshipId: string
  status: string
  onSubmitted?: () => void
}

export function MasterDetailLogbook({
  internshipId,
  status,
  onSubmitted,
}: MasterDetailLogbookProps) {
  const { addToast } = useToast()
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(0)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [departmentInput, setDepartmentInput] = useState<string>('')
  const [contentInput, setContentInput] = useState<string>('')
  const [showSubmitConfirm, setShowSubmitConfirm] = useState<boolean>(false)
  const [viewMode, setViewMode] = useState<'editor' | 'accordion'>('editor')
  const [expandedAccordionLogs, setExpandedAccordionLogs] = useState<Record<number, boolean>>({
    0: true,
  })

  const toggleAccordionLog = (index: number) => {
    setExpandedAccordionLogs((prev) => ({
      ...prev,
      [index]: !prev[index],
    }))
  }

  // Fetch daily logs grid
  const {
    data: days = [],
    isLoading,
    refetch,
  } = useQuery<ExpectedWorkingDay[]>({
    queryKey: ['student', 'internship', internshipId, 'daily-logs'],
    queryFn: () => fetchStudentExpectedWorkingDays(internshipId),
    select: (data) => {
      return data
    },
  })

  // Synchronize local input state whenever selected day changes
  const currentDay: ExpectedWorkingDay | undefined = days[selectedDayIndex]

  // Update inputs when switching days
  const handleSelectDay = (index: number) => {
    setSelectedDayIndex(index)
    setSelectedFile(null)
    const target = days[index]
    if (target) {
      setDepartmentInput(target.department || '')
      setContentInput(target.content || '')
    }
  }

  // Mutation to save / update daily log (multipart/form-data)
  const saveLogMutation = useMutation({
    mutationFn: async () => {
      if (!currentDay) return

      const formData = new FormData()
      formData.append('date', currentDay.date)
      if (departmentInput.trim()) {
        formData.append('department', departmentInput.trim())
      }
      formData.append('content', contentInput.trim())

      if (selectedFile) {
        if (selectedFile.size > 5 * 1024 * 1024) {
          throw new Error('Dosya boyutu en fazla 5MB olabilir.')
        }
        formData.append('file', selectedFile)
      }

      if (currentDay.id) {
        // PATCH existing log
        await updateStudentDailyLog(currentDay.id, formData)
      } else {
        // POST new log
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

  // Mutation to submit complete logbook
  const submitLogbookMutation = useMutation({
    mutationFn: async () => {
      return submitStudentLogbook(internshipId)
    },
    onSuccess: () => {
      addToast({ variant: 'success', title: 'Staj defteriniz komisyona başarıyla teslim edildi!' })
      setShowSubmitConfirm(false)
      void queryClient.invalidateQueries({ queryKey: ['student'] })
      if (onSubmitted) onSubmitted()
    },
    onError: (err: { message?: string } | Error) => {
      addToast({ variant: 'error', title: err.message || 'Defter teslim edilemedi.' })
    },
  })

  const isOngoing = status === 'ONGOING'
  const isRevision = status === 'REVISION_REQUESTED'
  const isReadOnly = !isOngoing && !isRevision

  // In revision state: student can only edit revision-flagged days!
  const isCurrentDayEditable =
    !isReadOnly && (isOngoing || (isRevision && currentDay?.isRevisionFlagged))

  const totalDays = days.length
  const filledDaysCount = days.filter((d) => d.isFilled).length
  const allDaysFilled = totalDays > 0 && filledDaysCount === totalDays

  const weekGroups = useMemo(() => groupLogbookDaysByWeek(days), [days])

  // Collapsed state for each week.
  const [collapsedWeeks, setCollapsedWeeks] = useState<Record<number, boolean>>({})

  // Auto-expand the week containing selectedDayIndex
  useEffect(() => {
    const activeGroup = weekGroups.find((g) =>
      g.days.some((d) => d.originalIndex === selectedDayIndex)
    )
    if (activeGroup && collapsedWeeks[activeGroup.weekIndex]) {
      setCollapsedWeeks((prev) => ({ ...prev, [activeGroup.weekIndex]: false }))
    }
  }, [selectedDayIndex, weekGroups, collapsedWeeks])

  const toggleWeek = (weekIndex: number) => {
    setCollapsedWeeks((prev) => ({
      ...prev,
      [weekIndex]: !prev[weekIndex],
    }))
  }

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-gray-200 bg-white">
        <div className="flex items-center gap-3 text-sm text-gray-500">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-navy border-t-transparent" />
          Staj defteri ve günleri yükleniyor...
        </div>
      </div>
    )
  }

  if (days.length === 0) {
    return (
      <div className="p-6 rounded-2xl border border-amber-200 bg-amber-50 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div>
          <h4 className="text-sm font-bold text-amber-900">Geçersiz Tarih Aralığı</h4>
          <p className="text-xs text-amber-700 mt-1">
            Bu stajın tarih aralığı geçersiz. Komisyonla iletişime geçin.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {/* View Mode Toggle Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2.5 rounded-2xl border border-gray-200 shadow-sm">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('accordion')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
              viewMode === 'accordion'
                ? 'bg-navy text-white shadow-sm'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Akordeon Görünümü ({totalDays} Gün)
          </button>
          <button
            type="button"
            onClick={() => setViewMode('editor')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
              viewMode === 'editor'
                ? 'bg-navy text-white shadow-sm'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Günlük Giriş / Düzenleyici
          </button>
        </div>

        <div className="flex items-center gap-3 pr-2">
          <span className="text-xs font-semibold text-navy">
            Tamamlanan: {filledDaysCount}/{totalDays}
          </span>
        </div>
      </div>

      {viewMode === 'accordion' ? (
        <StudentLogbookAccordionView
          days={days}
          expandedLogs={expandedAccordionLogs}
          isReadOnly={isReadOnly}
          isOngoing={isOngoing}
          isRevision={isRevision}
          onToggle={toggleAccordionLog}
          onEditDay={(index) => {
            setSelectedDayIndex(index)
            setViewMode('editor')
          }}
        />
      ) : (
        /* Master-Detail Layout */
        <div className="grid grid-cols-1 md:grid-cols-12 rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden min-h-[560px]">
        <StudentLogbookWeekNavigation
          groups={weekGroups}
          totalDays={totalDays}
          filledDaysCount={filledDaysCount}
          selectedDayIndex={selectedDayIndex}
          collapsedWeeks={collapsedWeeks}
          onToggleWeek={toggleWeek}
          onSelectDay={handleSelectDay}
        />

        <StudentLogbookDayEditor
          day={currentDay}
          isEditable={isCurrentDayEditable}
          department={departmentInput}
          content={contentInput}
          selectedFile={selectedFile}
          fileInputRef={fileInputRef}
          isSaving={saveLogMutation.isPending}
          onDepartmentChange={setDepartmentInput}
          onContentChange={setContentInput}
          onFileSelect={setSelectedFile}
          onClearFile={() => setSelectedFile(null)}
          onOpenFilePicker={() => fileInputRef.current?.click()}
          onSave={() => saveLogMutation.mutate()}
        />
      </div>
      )}

      {/* Global Defter Submit Bar */}
      {(isOngoing || isRevision) && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-gray-200 shadow-sm">
          <div>
            <h4 className="text-sm font-bold text-navy">Staj Defteri Teslimi</h4>
            <p className="text-xs text-gray-500 mt-0.5">
              {allDaysFilled
                ? 'Tüm staj günleri dolduruldu. Defterinizi nihai onaya sunabilirsiniz.'
                : `Defteri teslim edebilmek için tüm günlerin (${filledDaysCount}/${totalDays}) doldurulması zorunludur.`}
            </p>
          </div>

          <button
            type="button"
            id="submit-logbook-btn"
            disabled={!allDaysFilled || submitLogbookMutation.isPending}
            onClick={() => setShowSubmitConfirm(true)}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-700 text-white text-sm font-bold hover:bg-emerald-800 disabled:opacity-40 transition shadow-md shrink-0"
          >
            <Send className="h-4 w-4" />
            {submitLogbookMutation.isPending
              ? 'Teslim Ediliyor...'
              : 'Defteri Komisyona Gönder'}
          </button>
        </div>
      )}

      {/* Submission Confirm Dialog */}
      <ConfirmDialog
        open={showSubmitConfirm}
        title="Staj Defterini Teslim Et"
        description="Staj defterinizi teslim ettikten sonra günlük kayıtları kilitlenecek ve işvereninizin değerlendirmesine sunulacaktır. Onaylıyor musunuz?"
        confirmLabel="Evet, Teslim Et"
        cancelLabel="Vazgeç"
        variant="primary"
        loading={submitLogbookMutation.isPending}
        onConfirm={() => submitLogbookMutation.mutate()}
        onCancel={() => setShowSubmitConfirm(false)}
      />
    </div>
  )
}
