import { useState, useRef, useMemo, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  CheckCircle2,
  Circle,
  AlertTriangle,
  Upload,
  Paperclip,
  Trash2,
  Send,
  Save,
  AlertCircle,
  ChevronDown,
  ChevronRight,
  ChevronUp,
} from 'lucide-react'
import { api } from '../../../lib/api'
import { useToast } from '../../../components/ui'
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog'
import type { ExpectedWorkingDay } from '../types'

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
    queryFn: async () => {
      const res = await api.get<ExpectedWorkingDay[]>(
        `/student/internships/${internshipId}/daily-logs`,
      )
      return res.data
    },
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
        await api.patch(`/student/daily-logs/${currentDay.id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
      } else {
        // POST new log
        await api.post(`/student/internships/${internshipId}/daily-logs`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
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
      const res = await api.post(`/student/internships/${internshipId}/submit-logbook`)
      return res.data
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

  // Group days by calendar week for clean accordion view
  interface WeekGroup {
    weekIndex: number
    label: string
    dateRange: string
    days: { day: ExpectedWorkingDay; originalIndex: number }[]
    filledCount: number
    hasRevision: boolean
  }

  const weekGroups = useMemo(() => {
    const groups: WeekGroup[] = []
    let currentGroup: WeekGroup | null = null
    let currentWeekNum = 0

    days.forEach((day, idx) => {
      const d = new Date(day.date)
      const dayOfWeek = (d.getDay() + 6) % 7 // 0=Mon, 6=Sun
      const monday = new Date(d)
      monday.setDate(d.getDate() - dayOfWeek)
      const weekKey = monday.toISOString().slice(0, 10)

      if (!currentGroup || currentGroup.dateRange !== weekKey) {
        currentWeekNum++
        currentGroup = {
          weekIndex: currentWeekNum,
          label: `${currentWeekNum}. Hafta`,
          dateRange: weekKey,
          days: [],
          filledCount: 0,
          hasRevision: false,
        }
        groups.push(currentGroup)
      }

      currentGroup.days.push({ day, originalIndex: idx })
      if (day.isFilled) currentGroup.filledCount++
      if (day.isRevisionFlagged) currentGroup.hasRevision = true
    })

    return groups
  }, [days])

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
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b pb-3">
            <div>
              <h3 className="text-sm font-bold text-navy">Günlük Staj Raporları Akordeonu</h3>
              <p className="text-xs text-gray-500">
                Tüm günlerin rapor ve ek belgelerini buradan inceleyebilirsiniz.
              </p>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-navy/5 text-navy">
              Toplam {days.length} Kayıt
            </span>
          </div>

          <div className="space-y-2 mt-3">
            {days.map((day, idx) => {
              const isExpanded = Boolean(expandedAccordionLogs[idx])
              const preview =
                day.content.trim().length > 60
                  ? `${day.content.trim().slice(0, 60)}...`
                  : day.content.trim()
              const formattedDate = new Date(day.date).toLocaleDateString('tr-TR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
              })

              return (
                <div
                  key={day.date}
                  className="rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm transition hover:border-navy/40"
                >
                  <button
                    type="button"
                    onClick={() => toggleAccordionLog(idx)}
                    className="w-full flex items-center justify-between p-3.5 text-left transition hover:bg-gray-50/80 gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`grid h-6 w-6 place-items-center rounded-full text-xs font-bold shrink-0 ${
                          day.isFilled
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-navy">
                            Gün {idx + 1} — {formattedDate}
                          </span>
                          {day.isRevisionFlagged && (
                            <span className="flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold bg-rose-100 text-rose-800">
                              <AlertTriangle className="h-2.5 w-2.5" />
                              Revizyon
                            </span>
                          )}
                          {(day.attachmentStorageKey || day.attachmentUrl) && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-50 text-[10px] font-semibold text-blue-700 border border-blue-200">
                              <Paperclip className="h-2.5 w-2.5" />
                              Ek
                            </span>
                          )}
                        </div>
                        {!isExpanded && (
                          <p className="text-xs text-gray-500 truncate mt-0.5 max-w-md">
                            {preview || (day.isFilled ? '(İçerik mevcut)' : '(Henüz doldurulmadı)')}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 text-gray-400">
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="p-4 border-t border-gray-100 bg-gray-50/50 space-y-3">
                      <div className="rounded-lg bg-white p-3.5 border border-gray-200/80 text-xs text-gray-800 leading-relaxed whitespace-pre-wrap break-words font-sans">
                        {day.content || 'Bu gün için henüz bir açıklama girilmemiş.'}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        {(day.attachmentStorageKey || day.attachmentUrl) ? (
                          <a
                            href={day.attachmentUrl || `/api/v1/daily-logs/${day.id}/attachment`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-gray-300 text-xs font-semibold text-navy hover:bg-navy/5 transition shadow-sm"
                          >
                            <Paperclip className="h-3.5 w-3.5 text-navy" />
                            Ek Belgeyi Görüntüle / İndir
                          </a>
                        ) : (
                          <span className="text-xs text-gray-400">Ek belge yüklenmemiş.</span>
                        )}

                        {!isReadOnly && (isOngoing || (isRevision && day.isRevisionFlagged)) && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedDayIndex(idx)
                              setViewMode('editor')
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy text-white text-xs font-semibold hover:bg-navy-light transition shadow-sm"
                          >
                            Bu Günü Düzenle
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        /* Master-Detail Layout */
        <div className="grid grid-cols-1 md:grid-cols-12 rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden min-h-[560px]">
        {/* Left Master Sidebar: Day Index */}
        <div className="md:col-span-4 lg:col-span-3 border-r border-gray-200 flex flex-col bg-gray-50/50">
          <div className="p-4 border-b border-gray-200 bg-white">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-navy">
                Staj Günleri
              </span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-navy/5 text-navy">
                {filledDaysCount} / {totalDays} Gün
              </span>
            </div>
            <div className="mt-2 w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-emerald-600 h-1.5 rounded-full transition-all duration-300"
                style={{ width: `${totalDays ? (filledDaysCount / totalDays) * 100 : 0}%` }}
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[500px]">
            {weekGroups.map((group) => {
              const isCollapsed = collapsedWeeks[group.weekIndex]
              const hasSelectedDay = group.days.some((d) => d.originalIndex === selectedDayIndex)

              return (
                <div key={group.weekIndex} className="border-b border-gray-200/60 last:border-b-0">
                  <button
                    type="button"
                    onClick={() => toggleWeek(group.weekIndex)}
                    className={`w-full flex items-center justify-between px-3 py-2 text-left transition ${
                      hasSelectedDay ? 'bg-navy/5 font-semibold text-navy' : 'bg-gray-100/70 hover:bg-gray-100 text-gray-700'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      {isCollapsed ? (
                        <ChevronRight className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 text-navy shrink-0" />
                      )}
                      <span className="text-xs font-bold text-navy truncate">{group.label}</span>
                      <span className="text-[10px] text-gray-400 hidden sm:inline">
                        (Gün {group.days[0]?.day.dayNumber}-{group.days[group.days.length - 1]?.day.dayNumber})
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {group.hasRevision && (
                        <span className="flex items-center gap-0.5 rounded px-1 py-0.5 text-[9px] font-bold bg-rose-100 text-rose-800">
                          <AlertTriangle className="h-2.5 w-2.5" />
                          Revizyon
                        </span>
                      )}
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          group.filledCount === group.days.length
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-gray-200 text-gray-600'
                        }`}
                      >
                        {group.filledCount}/{group.days.length}
                      </span>
                    </div>
                  </button>

                  {!isCollapsed && (
                    <div className="divide-y divide-gray-100 bg-white">
                      {group.days.map(({ day, originalIndex }) => {
                        const isSelected = originalIndex === selectedDayIndex
                        return (
                          <button
                            key={day.date}
                            type="button"
                            onClick={() => handleSelectDay(originalIndex)}
                            className={`w-full flex items-center justify-between px-3 py-2.5 text-left transition pl-6 ${
                              isSelected
                                ? 'bg-navy text-white font-semibold shadow-sm'
                                : day.isRevisionFlagged
                                ? 'bg-rose-50/70 hover:bg-rose-50 text-rose-950 font-medium'
                                : day.isFilled
                                ? 'hover:bg-gray-50 text-gray-800'
                                : 'hover:bg-gray-50 text-gray-500'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                                  isSelected
                                    ? 'bg-white text-navy'
                                    : day.isFilled
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-gray-200 text-gray-600'
                                }`}
                              >
                                {day.dayNumber}
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs font-medium truncate">
                                  {new Date(day.date).toLocaleDateString('tr-TR', {
                                    day: 'numeric',
                                    month: 'short',
                                    weekday: 'short',
                                  })}
                                </p>
                                {day.department && (
                                  <p
                                    className={`text-[10px] truncate max-w-[110px] ${
                                      isSelected ? 'text-white/80' : 'text-gray-400'
                                    }`}
                                  >
                                    {day.department}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="shrink-0 ml-2">
                              {day.isRevisionFlagged ? (
                                <AlertTriangle
                                  className={`h-3.5 w-3.5 ${isSelected ? 'text-amber-300' : 'text-rose-600'}`}
                                />
                              ) : day.isFilled ? (
                                <CheckCircle2
                                  className={`h-3.5 w-3.5 ${isSelected ? 'text-emerald-300' : 'text-emerald-600'}`}
                                />
                              ) : (
                                <Circle className={`h-3.5 w-3.5 ${isSelected ? 'text-white/40' : 'text-gray-300'}`} />
                              )}
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Right Detail Viewport: Day Editor / Viewer */}
        <div className="md:col-span-8 lg:col-span-9 p-6 flex flex-col justify-between">
          {currentDay ? (
            <div className="space-y-5">
              {/* Day Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-navy">
                      Gün {currentDay.dayNumber}:{' '}
                      {new Date(currentDay.date).toLocaleDateString('tr-TR', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                        weekday: 'long',
                      })}
                    </h3>
                    {currentDay.isFilled ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                        <CheckCircle2 className="h-3 w-3" />
                        Dolduruldu
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-600">
                        Boş
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Bu tarihte kurumda yürüttüğünüz çalışmaları özetleyiniz.
                  </p>
                </div>

                {currentDay.isRevisionFlagged && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold bg-rose-100 text-rose-900 border border-rose-200">
                    <AlertTriangle className="h-4 w-4 text-rose-600" />
                    Komisyon Revizyon İstedi
                  </span>
                )}
              </div>

              {/* Revision note banner for this specific day */}
              {currentDay.revisionNote && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2.5">
                  <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Komisyonun Bu Gün İçin Notu:</span>{' '}
                    {currentDay.revisionNote}
                  </div>
                </div>
              )}

              {/* Form fields */}
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="day-department"
                    className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5"
                  >
                    Çalışılan Departman / Birim
                  </label>
                  <input
                    id="day-department"
                    type="text"
                    disabled={!isCurrentDayEditable}
                    value={departmentInput}
                    onChange={(e) => setDepartmentInput(e.target.value)}
                    placeholder="Örn: Ar-Ge Merkezi, Yazılım Geliştirme, Sistem Yönetimi..."
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-navy focus:outline-none focus:ring-1 focus:ring-navy disabled:bg-gray-50 disabled:text-gray-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="day-content"
                    className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5"
                  >
                    Yapılan İşler ve Kazanımlar
                  </label>
                  <textarea
                    id="day-content"
                    rows={6}
                    disabled={!isCurrentDayEditable}
                    value={contentInput}
                    onChange={(e) => setContentInput(e.target.value)}
                    placeholder="Bugün gerçekleştirdiğiniz görevler, incelenen teknolojiler, karşılaşılan problemler ve çözümleri detaylandırınız..."
                    className="w-full rounded-xl border border-gray-300 p-3.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-navy focus:outline-none focus:ring-1 focus:ring-navy disabled:bg-gray-50 disabled:text-gray-500"
                  />
                </div>

                {/* File Attachment */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                    Ek Belge / Ekran Görüntüsü (İsteğe Bağlı, Maks. 5MB)
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    {(currentDay.attachmentStorageKey || currentDay.attachmentUrl) && (
                      <a
                        href={currentDay.attachmentUrl || `/api/v1/daily-logs/${currentDay.id}/attachment`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy/10 text-xs text-navy font-semibold border border-navy/20 hover:bg-navy/20 transition shadow-sm"
                      >
                        <Paperclip className="h-3.5 w-3.5 text-navy" />
                        Kayıtlı Ek Dosyayı Görüntüle / İndir
                      </a>
                    )}

                    {selectedFile && (
                      <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-50 text-xs text-blue-900 font-medium border border-blue-200">
                        <Paperclip className="h-3.5 w-3.5 text-blue-600" />
                        {selectedFile.name} ({(selectedFile.size / 1024).toFixed(0)} KB)
                        <button
                          type="button"
                          onClick={() => setSelectedFile(null)}
                          className="text-blue-500 hover:text-blue-800"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </span>
                    )}

                    {isCurrentDayEditable && (
                      <>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".pdf,image/png,image/jpeg"
                          onChange={(e) => {
                            if (e.target.files?.[0]) {
                              setSelectedFile(e.target.files[0])
                            }
                          }}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-300 bg-white text-xs font-semibold text-gray-700 hover:bg-gray-50 transition shadow-sm"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          {currentDay.attachmentStorageKey ? 'Dosyayı Değiştir' : 'Dosya Ekle'}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-gray-400">
              Lütfen sol menüden bir gün seçiniz.
            </div>
          )}

          {/* Action footer for the day */}
          <div className="flex items-center justify-between border-t border-gray-100 pt-4 mt-6">
            <span className="text-xs text-gray-500">
              {isCurrentDayEditable
                ? 'Değişikliklerin kaydedilmesi için Kaydet butonuna basınız.'
                : 'Bu gün salt okunur durumdadır.'}
            </span>

            {isCurrentDayEditable && (
              <button
                type="button"
                id="save-daily-log-btn"
                disabled={saveLogMutation.isPending || !contentInput.trim()}
                onClick={() => saveLogMutation.mutate()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy text-white text-sm font-semibold hover:bg-navy-light disabled:opacity-50 transition shadow-sm"
              >
                <Save className="h-4 w-4" />
                {saveLogMutation.isPending ? 'Kaydediliyor...' : 'Günü Kaydet'}
              </button>
            )}
          </div>
        </div>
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
