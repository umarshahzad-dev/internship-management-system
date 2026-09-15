import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  FileSignature,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Send,
  Upload,
  FileText,
  Clock,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Paperclip,
} from 'lucide-react'
import { api } from '../../../lib/api'
import { DocumentTitle } from '../../../routes/pages'
import {
  PageHeader,
  Panel,
  DataToolbar,
  Table,
  Button,
  Badge,
  Modal,
  Textarea,
  Input,
  Select,
  Pagination,
  EmptyState,
  ErrorState,
  LoadingState,
  DocumentPreviewModal,
} from '../../../components/ui'
import { useToast } from '../../../components/ui/useToast'

interface EvaluationListItem {
  internshipId: string
  studentName: string
  studentNumber: string
  companyName: string
  endDate: string
  employerEvaluationStatus: 'SUBMITTED' | 'PENDING' | 'MANUAL'
  submittedAt: string | null
}

interface EvaluationDetail {
  internship: {
    id: string
    startDate: string
    endDate: string
    totalDays: number
    status: string
  }
  student: {
    name: string
    number: string
    department: string
  }
  company: {
    name: string
    supervisorName: string
  }
  logs: Array<{
    id: string
    date: string
    department: string
    content: string
    attachmentUrl: string | null
    revisionRequested: boolean
  }>
  evaluation: {
    method: string
    employerName: string
    grades: Record<string, { letter: string; score: number }>
    submittedAt: string | null
    ipAddress?: string | null
  } | null
  documents: {
    basvuruFormuUrl: string
    stajDefteriUrl: string
    sicilFisiUrl: string | null
  }
}

const CRITERIA_LABELS: Record<string, string> = {
  attendance: '1. Devam Durumu',
  effort: '2. Çalışma Gayreti ve İlgisi',
  timeliness: '3. Görevleri Zamanında Yapma',
  conduct: '4. İş Yeri Kurallarına Uyum ve Davranış',
  teamwork: '5. Ekip Çalışmasına Yatkınlık',
  ethics: '6. Mesleki ve Etik Sorumluluk',
  self_improvement: '7. Kendini Geliştirme İsteği',
}

const LETTER_TO_SCORE: Record<string, number> = {
  A: 5,
  B: 4,
  C: 3,
  D: 2,
  E: 1,
}

function formatGrade(gradeValue: unknown): string {
  if (!gradeValue) return '—'
  if (typeof gradeValue === 'string') {
    const letter = gradeValue.toUpperCase()
    const score = LETTER_TO_SCORE[letter] ?? '?'
    return `${letter} (${score} Puan)`
  }
  if (typeof gradeValue === 'object' && gradeValue !== null) {
    const val = gradeValue as { letter?: string; score?: number }
    const letter = val.letter || '—'
    const score = val.score ?? (LETTER_TO_SCORE[letter] ?? '?')
    return `${letter} (${score} Puan)`
  }
  if (typeof gradeValue === 'number') {
    return `${gradeValue} Puan`
  }
  return String(gradeValue)
}

const GRADE_OPTIONS = [
  { value: 'A', label: 'A (Pekiyi - 5)' },
  { value: 'B', label: 'B (İyi - 4)' },
  { value: 'C', label: 'C (Orta - 3)' },
  { value: 'D', label: 'D (Geçer - 2)' },
  { value: 'E', label: 'E (Yetersiz - 1)' },
]

export function AcademicEvaluationsPage() {
  const [activeTab] = useState('ALL')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 15

  const queryClient = useQueryClient()
  const { addToast } = useToast()

  // Active view: list vs master-detail
  const [selectedInternshipId, setSelectedInternshipId] = useState<string | null>(null)
  const [previewDocument, setPreviewDocument] = useState<{ url: string; filename: string } | null>(null)
  const [expandedLogs, setExpandedLogs] = useState<Record<number, boolean>>({ 0: true })

  const toggleLog = (index: number) => {
    setExpandedLogs((prev) => ({
      ...prev,
      [index]: !prev[index],
    }))
  }

  // Action Modals
  const [confirmModal, setConfirmModal] = useState<{
    open: boolean
    type: 'PASS' | 'FAIL'
  }>({ open: false, type: 'PASS' })
  const [confirmNote, setConfirmNote] = useState('')

  const [revisionModal, setRevisionModal] = useState(false)
  const [revisionReason, setRevisionReason] = useState('')

  const [manualEvalModal, setManualEvalModal] = useState(false)
  const [manualEmployerName, setManualEmployerName] = useState('')
  const [manualGrades, setManualGrades] = useState<Record<string, string>>({
    attendance: 'A',
    effort: 'A',
    timeliness: 'A',
    conduct: 'A',
    teamwork: 'A',
    ethics: 'A',
    self_improvement: 'A',
  })
  const [manualFileBase64, setManualFileBase64] = useState<string | null>(null)
  const [manualFileName, setManualFileName] = useState('')

  // Query evaluations list
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['academic', 'evaluations', activeTab, search, page],
    queryFn: async () => {
      const res = await api.get<{
        items: EvaluationListItem[]
        total: number
        page: number
        limit: number
      }>('/academic/evaluations', {
        params: {
          status: activeTab === 'ALL' ? undefined : activeTab,
          page,
          limit: pageSize,
        },
      })
      return res.data
    },
  })

  // Query evaluation detail
  const detailQuery = useQuery({
    queryKey: ['academic', 'evaluation-detail', selectedInternshipId],
    queryFn: async () => {
      if (!selectedInternshipId) return null
      const res = await api.get<EvaluationDetail>(`/academic/evaluations/${selectedInternshipId}`)
      return res.data
    },
    enabled: Boolean(selectedInternshipId),
  })

  // Document download handler
  const handleDownloadDoc = async (url: string, filename: string) => {
    try {
      const res = await api.get(url, { responseType: 'blob' })
      const blobUrl = window.URL.createObjectURL(new Blob([res.data]))
      const link = document.createElement('a')
      link.href = blobUrl
      link.setAttribute('download', filename)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(blobUrl)
    } catch {
      addToast({ variant: 'error', title: 'Belge indirilemedi.' })
    }
  }

  // Mutations
  const finalizeMutation = useMutation({
    mutationFn: async ({ result, note }: { result: 'PASS' | 'FAIL'; note?: string }) => {
      if (!selectedInternshipId) return
      await api.post(`/academic/evaluations/${selectedInternshipId}/finalize`, { result, note })
    },
    onSuccess: (_, vars) => {
      addToast({
        title: 'Değerlendirme Tamamlandı',
        message: `Staj başarıyla ${vars.result === 'PASS' ? 'GEÇTİ (Onaylandı)' : 'KALDI (Reddedildi)'} olarak kesinleştirildi.`,
        variant: 'success',
      })
      void queryClient.invalidateQueries({ queryKey: ['academic'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      setConfirmModal({ open: false, type: 'PASS' })
      setConfirmNote('')
      setSelectedInternshipId(null)
    },
    onError: (err: any) => {
      addToast({ title: 'Hata', message: err.message || 'Kesinleştirme işlemi yapılamadı.', variant: 'error' })
    },
  })

  const revisionMutation = useMutation({
    mutationFn: async (reason: string) => {
      if (!selectedInternshipId) return
      await api.post(`/academic/evaluations/${selectedInternshipId}/request-revision`, { reason })
    },
    onSuccess: () => {
      addToast({
        title: 'Düzeltme İstendi',
        message: 'Staj defteri günlük kayıtları öğrencinin düzenlemesine açıldı.',
        variant: 'success',
      })
      queryClient.invalidateQueries({ queryKey: ['academic', 'evaluations'] })
      queryClient.invalidateQueries({ queryKey: ['academic', 'dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['academic', 'evaluation-detail', selectedInternshipId] })
      setRevisionModal(false)
      setRevisionReason('')
      setSelectedInternshipId(null)
    },
    onError: (err: any) => {
      addToast({ title: 'Hata', message: err.message || 'Revizyon talebi gönderilemedi.', variant: 'error' })
    },
  })

  const resendLinkMutation = useMutation({
    mutationFn: async () => {
      if (!selectedInternshipId) return
      const res = await api.post<{ success: boolean; message: string }>(
        `/academic/evaluations/${selectedInternshipId}/resend-employer-link`,
      )
      return res.data
    },
    onSuccess: (res) => {
      addToast({ title: 'Bağlantı Gönderildi', message: res?.message || 'İşveren değerlendirme linki yenilendi.', variant: 'success' })
    },
    onError: (err: any) => {
      addToast({ title: 'Hata', message: err.message || 'Link gönderilemedi.', variant: 'error' })
    },
  })

  const manualEvalMutation = useMutation({
    mutationFn: async () => {
      if (!selectedInternshipId) return
      const formattedGrades: Record<string, { letter: string }> = {}
      for (const [k, v] of Object.entries(manualGrades)) {
        formattedGrades[k] = { letter: v }
      }

      await api.post(`/academic/evaluations/${selectedInternshipId}/manual-evaluation`, {
        employerName: manualEmployerName.trim(),
        grades: formattedGrades,
        scannedPdfBase64: manualFileBase64 || undefined,
      })
    },
    onSuccess: () => {
      addToast({ title: 'Sicil Fişi Kaydedildi', message: 'Elden teslim sicil fişi ve notlar sisteme aktarıldı.', variant: 'success' })
      queryClient.invalidateQueries({ queryKey: ['academic', 'evaluation-detail', selectedInternshipId] })
      queryClient.invalidateQueries({ queryKey: ['academic', 'evaluations'] })
      setManualEvalModal(false)
      setManualEmployerName('')
      setManualFileBase64(null)
      setManualFileName('')
    },
    onError: (err: any) => {
      addToast({ title: 'Hata', message: err.message || 'Sicil fişi kaydedilemedi.', variant: 'error' })
    },
  })

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.type !== 'application/pdf') {
      addToast({ title: 'Geçersiz Dosya', message: 'Yalnızca PDF dosyası yükleyebilirsiniz.', variant: 'error' })
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      addToast({ title: 'Dosya Boyutu Büyük', message: 'Belge en fazla 10MB olabilir.', variant: 'error' })
      return
    }

    setManualFileName(file.name)
    const reader = new FileReader()
    reader.onload = () => {
      setManualFileBase64(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  const employerStatusBadge = (st: string) => {
    switch (st) {
      case 'SUBMITTED':
        return <Badge variant="success">İşveren Puanladı</Badge>
      case 'MANUAL':
        return <Badge variant="info">Elden Teslim Edildi</Badge>
      case 'PENDING':
      default:
        return <Badge variant="warning">İşveren Bekleniyor</Badge>
    }
  }

  const columns = [
    {
      key: 'student',
      header: 'ÖĞRENCİ',
      render: (row: EvaluationListItem) => (
        <div>
          <p className="font-semibold text-gray-900">{row.studentName}</p>
          <p className="font-mono text-xs text-gray-500">{row.studentNumber}</p>
        </div>
      ),
    },
    {
      key: 'company',
      header: 'FİRMA',
      render: (row: EvaluationListItem) => (
        <span className="text-gray-700 font-medium">{row.companyName}</span>
      ),
    },
    {
      key: 'endDate',
      header: 'BİTİŞ TARİHİ',
      render: (row: EvaluationListItem) => (
        <span className="tabular-nums text-xs text-gray-600">{row.endDate}</span>
      ),
    },
    {
      key: 'status',
      header: 'İŞVEREN DEĞERLENDİRMESİ',
      render: (row: EvaluationListItem) => employerStatusBadge(row.employerEvaluationStatus),
    },
    {
      key: 'actions',
      header: 'İŞLEMLER',
      render: (row: EvaluationListItem) => (
        <Button
          variant="primary"
          onClick={() => {
            setSelectedInternshipId(row.internshipId)
            setExpandedLogs({ 0: true })
          }}
          className="flex items-center gap-1.5"
        >
          <FileSignature className="h-3.5 w-3.5" />
          <span>Değerlendir</span>
        </Button>
      ),
    },
  ]

  const totalPages = data ? Math.max(1, Math.ceil(data.total / pageSize)) : 1

  // =========================================================================
  // VIEW: MASTER-DETAIL LOGBOOK GRADING SCREEN
  // =========================================================================
  if (selectedInternshipId) {
    const detail = detailQuery.data

    return (
      <>
        <DocumentTitle title={`Staj Defteri Değerlendirme · ${detail?.student.name || ''}`} />
        <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b pb-4">
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                onClick={() => setSelectedInternshipId(null)}
                className="flex items-center gap-1.5"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Listeye Dön</span>
              </Button>
              <div>
                <h1 className="text-lg font-bold text-navy">
                  Staj Defteri ve Notlandırma: {detail?.student.name} ({detail?.student.number})
                </h1>
                <p className="text-xs text-gray-500">
                  {detail?.company.name} · {detail?.internship.startDate} &rarr; {detail?.internship.endDate} ({detail?.internship.totalDays} Günlük Kayıt)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                id="btn-download-staj-defteri"
                onClick={() => void handleDownloadDoc(`/internships/${selectedInternshipId}/staj-defteri`, `staj-defteri-${detail?.student.number || 'belge'}.pdf`)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:bg-gray-50 shadow-sm transition"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Staj Defteri PDF</span>
              </button>
              <button type="button" onClick={() => setPreviewDocument({ url: `/internships/${selectedInternshipId}/staj-defteri`, filename: `staj-defteri-${detail?.student.number || 'belge'}.pdf` })} className="inline-flex items-center gap-1.5 rounded-lg border border-navy/30 bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:bg-navy/5 shadow-sm transition">Görüntüle</button>

              {detail?.internship.status === 'COMPLETED' ? (
                <>
                  <button
                  type="button"
                  id="btn-download-sicil-fisi"
                  onClick={() => void handleDownloadDoc(`/internships/${selectedInternshipId}/sicil-fisi`, `sicil-fisi-${detail?.student.number || 'belge'}.pdf`)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-purple-300 bg-purple-50 px-3 py-1.5 text-xs font-semibold text-purple-800 hover:bg-purple-100 shadow-sm transition"
                >
                  <FileSignature className="h-3.5 w-3.5" />
                  <span>Sicil Fişi PDF</span>
                  </button>
                  <button type="button" onClick={() => setPreviewDocument({ url: `/internships/${selectedInternshipId}/sicil-fisi`, filename: `sicil-fisi-${detail?.student.number || 'belge'}.pdf` })} className="inline-flex items-center gap-1.5 rounded-lg border border-purple-300 bg-purple-50 px-3 py-1.5 text-xs font-semibold text-purple-800 hover:bg-purple-100 shadow-sm transition">Görüntüle</button>
                </>
              ) : (
                <span title="Staj tamamlanmadan indirilemez">
                  <button
                    type="button"
                    id="btn-download-sicil-fisi-disabled"
                    disabled
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-400 cursor-not-allowed shadow-none"
                  >
                    <FileSignature className="h-3.5 w-3.5" />
                    <span>Sicil Fişi PDF</span>
                  </button>
                </span>
              )}
            </div>
          </div>

          {detailQuery.isLoading ? (
            <LoadingState label="Staj defteri ve kayıtlar yükleniyor…" />
          ) : detail ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* LEFT & CENTER: DAILY LOGS ACCORDION (8 cols) */}
              <div className="lg:col-span-8 space-y-4">
                <Panel
                  title={`Günlük Staj Defteri Kayıtları (${detail.logs.length} Gün)`}
                  description="Öğrencinin her çalışma günü için sisteme işlediği iş ve teknik faaliyet raporları."
                >
                  <div className="max-h-[650px] overflow-y-auto space-y-2 pr-1 mt-3">
                    {detail.logs.length === 0 ? (
                      <p className="text-xs text-gray-500 p-2">Henüz günlük girilmemiş.</p>
                    ) : (
                      detail.logs.map((log, idx) => {
                        const isExpanded = Boolean(expandedLogs[idx])
                        const preview =
                          log.content.trim().length > 60
                            ? `${log.content.trim().slice(0, 60)}...`
                            : log.content.trim()
                        const formattedDate = new Date(log.date).toLocaleDateString('tr-TR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                        })

                        return (
                          <div
                            key={log.id}
                            className="rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm transition hover:border-navy/40"
                          >
                            <button
                              type="button"
                              onClick={() => toggleLog(idx)}
                              className="w-full flex items-center justify-between p-3.5 text-left transition hover:bg-gray-50/80 gap-3"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="grid h-6 w-6 place-items-center rounded-full bg-navy/10 text-navy text-xs font-bold shrink-0">
                                  {idx + 1}
                                </span>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-navy">
                                      Gün {idx + 1} — {formattedDate}
                                    </span>
                                    {log.revisionRequested && (
                                      <Badge variant="warning">Revizyon İstendi</Badge>
                                    )}
                                    {log.attachmentUrl && (
                                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-50 text-[10px] font-semibold text-blue-700 border border-blue-200">
                                        <Paperclip className="h-2.5 w-2.5" />
                                        Ek
                                      </span>
                                    )}
                                  </div>
                                  {!isExpanded && (
                                    <p className="text-xs text-gray-500 truncate mt-0.5 max-w-md">
                                      {preview || '(İçerik girilmemiş)'}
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
                                  {log.content || 'Bu gün için henüz bir açıklama girilmemiş.'}
                                </div>
                                {log.attachmentUrl && (
                                  <div className="flex items-center gap-2 pt-1">
                                    <a
                                      href={log.attachmentUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-gray-300 text-xs font-semibold text-navy hover:bg-navy/5 transition shadow-sm"
                                    >
                                      <Paperclip className="h-3.5 w-3.5 text-navy" />
                                      Ek Belgeyi Görüntüle / İndir
                                    </a>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )
                      })
                    )}
                  </div>
                </Panel>
              </div>

              {/* RIGHT PANEL: EMPLOYER EVALUATION / SICIL FISI (4 cols) */}
              <div className="lg:col-span-4 space-y-4">
                <Panel>
                  <div className="flex items-center justify-between border-b pb-3">
                    <div className="flex items-center gap-2">
                      <FileSignature className="h-4 w-4 text-navy" />
                      <h3 className="text-sm font-bold text-navy">İşveren Sicil Fişi</h3>
                    </div>
                    {detail.evaluation ? (
                      employerStatusBadge(detail.evaluation.method)
                    ) : (
                      <Badge variant="warning">Bekleniyor</Badge>
                    )}
                  </div>

                  <div className="mt-4 space-y-3">
                    {detail.evaluation ? (
                      <>
                        <div className="text-xs bg-gray-50 p-3 rounded border border-gray-100 space-y-1">
                          <p><strong className="text-gray-600">Değerlendiren:</strong> {detail.evaluation.employerName}</p>
                          <p><strong className="text-gray-600">Yöntem:</strong> {detail.evaluation.method === 'MANUAL_OVERRIDE' ? 'Elden Teslim (Taranmış)' : 'Dijital Onay'}</p>
                          {detail.evaluation.submittedAt && (
                            <p><strong className="text-gray-600">Tarih:</strong> {new Date(detail.evaluation.submittedAt).toLocaleDateString('tr-TR')}</p>
                          )}
                        </div>

                        <div className="space-y-2 text-xs">
                          {Object.entries(CRITERIA_LABELS).map(([key, label]) => {
                            const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())
                            const grade = detail.evaluation?.grades?.[key] ?? detail.evaluation?.grades?.[camelKey]
                            return (
                              <div key={key} className="flex items-center justify-between py-1 border-b border-gray-50">
                                <span className="text-gray-600 truncate pr-2">{label}</span>
                                <span className="font-bold text-navy bg-navy/5 px-2 py-0.5 rounded">
                                  {formatGrade(grade)}
                                </span>
                              </div>
                            )
                          })}
                        </div>
                      </>
                    ) : (
                      <div className="py-6 text-center space-y-3">
                        <p className="text-xs text-gray-500">
                          İşveren henüz dijital değerlendirme bağlantısını onaylamadı.
                        </p>
                        <Button
                          variant="outline"
                          onClick={() => resendLinkMutation.mutate()}
                          disabled={resendLinkMutation.isPending}
                          className="w-full flex items-center justify-center gap-1.5"
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span>Değerlendirme Linkini Yeniden Gönder</span>
                        </Button>
                      </div>
                    )}

                    <div className="pt-2 border-t">
                      <Button
                        variant="secondary"
                        onClick={() => setManualEvalModal(true)}
                        className="w-full flex items-center justify-center gap-1.5 text-xs"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>Elden Sicil Fişi Yükle</span>
                      </Button>
                    </div>
                  </div>
                </Panel>
              </div>
            </div>
          ) : null}

          {/* BOTTOM ACTION BAR (STICKY) */}
          <div className="sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-lg">
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <Clock className="h-4 w-4 text-gray-400" />
              <span>
                Not: Kesinleştirme işlemi sonucunda öğrenciye e-posta ile sonuç bildirilecek ve staj kaydı kilitlenecektir.
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!detail?.evaluation && (
                <span className="text-xs text-amber-700 bg-amber-50 px-2.5 py-1.5 rounded-lg border border-amber-200 font-medium">
                  İşveren değerlendirmesi tamamlanmadan staj tamamlanamaz.
                </span>
              )}

              <Button
                variant="outline"
                onClick={() => setRevisionModal(true)}
                className="flex items-center gap-1.5 text-navy border-gray-300 hover:bg-gray-50"
              >
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <span>Düzeltme İste</span>
              </Button>

              <Button
                variant="danger"
                onClick={() => setConfirmModal({ open: true, type: 'FAIL' })}
                className="flex items-center gap-1.5"
                disabled={!detail?.evaluation}
                title={!detail?.evaluation ? 'İşveren değerlendirmesi tamamlanmadan staj tamamlanamaz.' : undefined}
              >
                <XCircle className="h-4 w-4" />
                <span>Kaldı (Başarısız)</span>
              </Button>

              <Button
                variant="primary"
                onClick={() => setConfirmModal({ open: true, type: 'PASS' })}
                className="flex items-center gap-1.5"
                disabled={!detail?.evaluation}
                title={!detail?.evaluation ? 'İşveren değerlendirmesi tamamlanmadan staj tamamlanamaz.' : undefined}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Geçti (Başarılı)</span>
              </Button>
            </div>
          </div>
        </div>

        {/* FINALIZE CONFIRMATION MODAL */}
        <Modal
          open={confirmModal.open}
          onClose={() => setConfirmModal({ open: false, type: 'PASS' })}
          title={confirmModal.type === 'PASS' ? 'Stajı Başarılı (GEÇTİ) Kesinleştir' : 'Stajı Başarısız (KALDI) Kesinleştir'}
        >
          <div className="space-y-4">
            <div className={`p-3 rounded-lg border text-xs ${confirmModal.type === 'PASS' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red/10 border-red/20 text-red'}`}>
              <strong>Önemli Uyarı:</strong> Bu işlem geri alınamaz! Öğrencinin stajı{' '}
              {confirmModal.type === 'PASS' ? 'TAMAMLANDI' : 'REDDEDİLDİ'} olarak kaydedilecektir.
            </div>

            <Textarea
              label="Komisyon Değerlendirme Notu (İsteğe Bağlı)"
              rows={3}
              value={confirmNote}
              onChange={(e) => setConfirmNote(e.target.value)}
              placeholder="Örn: 20 iş günü başarıyla tamamlanmıştır…"
            />

            <div className="flex justify-end gap-2 border-t pt-3">
              <Button
                variant="outline"
                onClick={() => setConfirmModal({ open: false, type: 'PASS' })}
              >
                Vazgeç
              </Button>
              <Button
                variant={confirmModal.type === 'PASS' ? 'primary' : 'danger'}
                onClick={() => finalizeMutation.mutate({ result: confirmModal.type, note: confirmNote.trim() || undefined })}
                disabled={finalizeMutation.isPending}
              >
                {confirmModal.type === 'PASS' ? 'Onayla ve Kesinleştir' : 'Reddet ve Kesinleştir'}
              </Button>
            </div>
          </div>
        </Modal>

        {/* LOGBOOK REVISION MODAL */}
        <Modal
          open={revisionModal}
          onClose={() => setRevisionModal(false)}
          title="Staj Defteri Düzeltme Talebi"
        >
          <div className="space-y-4">
            <p className="text-xs text-gray-600">
              Öğrencinin staj defteri günlük kayıtları düzeltmeye açılacak ve belirttiğiniz gerekçe öğrenciye bildirilecektir (en az 10 karakter).
            </p>

            <Textarea
              label="Düzeltme Gerekçesi *"
              rows={4}
              value={revisionReason}
              onChange={(e) => setRevisionReason(e.target.value)}
              placeholder="Örn: 3. ve 4. günlerde yapılan teknik işlemler detaylandırılmalıdır…"
            />

            <div className="flex justify-end gap-2 border-t pt-3">
              <Button variant="outline" onClick={() => setRevisionModal(false)}>
                Vazgeç
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  if (revisionReason.trim().length < 10) {
                    addToast({ title: 'Uyarı', message: 'Gerekçe en az 10 karakter olmalıdır.', variant: 'error' })
                    return
                  }
                  revisionMutation.mutate(revisionReason.trim())
                }}
                disabled={revisionMutation.isPending}
              >
                Düzeltme Talebini Gönder
              </Button>
            </div>
          </div>
        </Modal>

        {/* MANUAL EVALUATION / SCANNED SICIL FISI MODAL */}
        <Modal
          open={manualEvalModal}
          onClose={() => setManualEvalModal(false)}
          title="Elden Sicil Fişi Girişi ve Tarama Yükleme"
        >
          <div className="space-y-4">
            <p className="text-xs text-gray-600">
              İşverenin elden kapalı zarfta teslim ettiği staj sicil fişindeki yetkili adını ve notları sisteme giriniz. Taranmış PDF belgesini yükleyebilirsiniz.
            </p>

            <Input
              label="Değerlendiren İş Yeri Yetkilisi / Amir Adı *"
              value={manualEmployerName}
              onChange={(e) => setManualEmployerName(e.target.value)}
              placeholder="Örn: Mehmet Özkan (Başmühendis)"
            />

            <div className="rounded-lg border p-4 bg-gray-50/50 space-y-3">
              <h4 className="text-xs font-bold text-navy uppercase">Kriter Notları</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {Object.entries(CRITERIA_LABELS).map(([key, label]) => (
                  <div key={key}>
                    <Select
                      label={label}
                      value={manualGrades[key]}
                      onChange={(e) => setManualGrades({ ...manualGrades, [key]: e.target.value })}
                      options={GRADE_OPTIONS}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Taranmış Sicil Fişi Belgesi (PDF, maks 10MB)
              </label>
              <input
                type="file"
                accept="application/pdf"
                onChange={handleFileUpload}
                className="block w-full text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-navy file:text-white hover:file:bg-navy/90"
              />
              {manualFileName && (
                <p className="mt-1 text-xs text-emerald-600">Seçilen dosya: {manualFileName}</p>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t pt-3">
              <Button variant="outline" onClick={() => setManualEvalModal(false)}>
                Vazgeç
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  if (!manualEmployerName.trim()) {
                    addToast({ title: 'Eksik Alan', message: 'Lütfen yetkili adını giriniz.', variant: 'error' })
                    return
                  }
                  manualEvalMutation.mutate()
                }}
                disabled={manualEvalMutation.isPending}
              >
                Kaydet ve Sisteme Aktar
              </Button>
            </div>
          </div>
        </Modal>
        <DocumentPreviewModal
          open={Boolean(previewDocument)}
          onClose={() => setPreviewDocument(null)}
          documentUrl={previewDocument?.url || ''}
          filename={previewDocument?.filename || 'belge'}
          mimeType="application/pdf"
        />
      </>
    )
  }

  // =========================================================================
  // VIEW: LIST OF INTERNSHIPS AWAITING EVALUATION
  // =========================================================================
  return (
    <>
      <DocumentTitle title="Staj Defteri Değerlendirmeleri" />
      <div className="space-y-6">
        <PageHeader
          title="Staj Defteri Değerlendirmeleri"
          description="Tamamlanan stajların günlük defter raporlarını, işveren sicil fişi notlarını inceleyin ve kesin not verin."
          backHref="/academic/dashboard"
          backLabel="Çalışma alanına dön"
        />

        <Panel>
          <div className="mt-2">
            <DataToolbar
              search={{
                value: search,
                onChange: (val) => {
                  setSearch(val)
                  setPage(1)
                },
                placeholder: 'Öğrenci adı, no veya firma ara…',
              }}
            />
          </div>

          {isLoading ? (
            <LoadingState label="Değerlendirme kuyruğu yükleniyor…" />
          ) : isError ? (
            <ErrorState
              title="Değerlendirmeler alınamadı"
              message="Veri yüklenirken bir hata meydana geldi."
              onRetry={() => void refetch()}
            />
          ) : data?.items.length === 0 ? (
            <EmptyState
              title="Değerlendirme bekleyen staj yok"
              message="Şu anda komisyon incelemesi bekleyen staj defteri bulunmamaktadır."
            />
          ) : (
            <div className="mt-4 space-y-4">
              <Table columns={columns} data={data?.items ?? []} />
              <Pagination
                page={page}
                totalPages={totalPages}
                onPageChange={setPage}
              />
            </div>
          )}
        </Panel>
      </div>
    </>
  )
}
