import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  Button,
  ErrorState,
  LoadingState,
  PageHeader,
  Panel,
  Select,
  Textarea,
  Input,
  Badge,
} from '../../../components/ui'
import { normalizeApiError, publicApi } from '../../../lib/api'
import { DocumentTitle } from '../../../routes/pages'
import { employerEvaluationCriteria } from '../../academic/components/EmployerEvaluationPanel'
import {
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Calendar,
  Building,
  User,
  AlertCircle,
  Paperclip,
} from 'lucide-react'

interface EvaluationContext {
  valid: true
  internshipId: string
  studentName: string
  companyName: string
  startDate: string
  endDate: string
}

interface DailyLog {
  id?: string
  logDate: string
  content: string
  department?: string | null
  attachmentUrl?: string | null
}

export function EmployerEvaluationPage() {
  const { token = '' } = useParams<{ token: string }>()
  const [employerName, setEmployerName] = useState('')
  const [comments, setComments] = useState('')
  const [grades, setGrades] = useState<Record<string, string>>({})
  const [submitState, setSubmitState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [submitError, setSubmitError] = useState('')
  const [signedAt, setSignedAt] = useState<string | null>(null)

  // Accordion state: set of expanded log indexes or dates
  const [expandedLogs, setExpandedLogs] = useState<Record<number, boolean>>({ 0: true })

  const toggleLog = (index: number) => {
    setExpandedLogs((prev) => ({
      ...prev,
      [index]: !prev[index],
    }))
  }

  const context = useQuery({
    queryKey: ['public-employer-evaluation', token],
    queryFn: async () =>
      (await publicApi.get<EvaluationContext>('/employer-evaluation/validate', { params: { token } }))
        .data,
    enabled: Boolean(token),
  })

  const logs = useQuery({
    queryKey: ['public-employer-daily-logs', token],
    queryFn: async () =>
      (await publicApi.get<DailyLog[]>('/employer-evaluation/daily-logs', { params: { token } }))
        .data,
    enabled: Boolean(token),
  })

  const complete = useMemo(
    () => employerEvaluationCriteria.every(([key]) => Boolean(grades[key])),
    [grades],
  )

  async function submit() {
    setSubmitState('loading')
    try {
      const response = await publicApi.post<{
        employerLogsApprovedAt?: string
        submittedAt?: string
      }>('/employer-evaluation/submit', {
        token,
        employerName: employerName.trim(),
        grades,
        comments: comments || null,
      })
      setSignedAt(
        response.data.employerLogsApprovedAt ?? response.data.submittedAt ?? new Date().toISOString(),
      )
      setSubmitState('success')
    } catch (error) {
      setSubmitError(normalizeApiError(error).message)
      setSubmitState('error')
    }
  }

  if (context.isLoading) {
    return (
      <main className="mx-auto max-w-5xl p-4 sm:p-6">
        <DocumentTitle title="İşveren değerlendirmesi" />
        <PageHeader
          title="İşveren değerlendirmesi"
          description="Değerlendirme bağlantısı doğrulanıyor..."
        />
        <LoadingState label="Değerlendirme bağlantısı doğrulanıyor" />
      </main>
    )
  }

  if (context.isError || !context.data) {
    return (
      <main className="mx-auto max-w-5xl p-4 sm:p-6">
        <DocumentTitle title="İşveren değerlendirmesi" />
        <PageHeader
          title="İşveren değerlendirmesi"
          description="İşveren tokenı ile güvenli staj değerlendirme sistemi."
        />
        <ErrorState
          title="Bağlantı Geçersiz veya Süresi Dolmuş"
          message={normalizeApiError(context.error).message}
        />
      </main>
    )
  }

  if (submitState === 'success') {
    return (
      <main className="mx-auto flex min-h-[80vh] max-w-2xl items-center justify-center p-4 sm:p-6">
        <DocumentTitle title="Değerlendirme Tamamlandı" />
        <Panel className="w-full text-center space-y-4 p-8">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-bold text-navy">Değerlendirme Başarıyla Alındı</h2>
          <p className="text-sm text-gray-600">
            Öğrencinin staj performansı değerlendirilmiş ve günlük kayıtlar tarafınızdan dijital olarak onaylanmıştır.
          </p>
          {signedAt ? (
            <div className="rounded-xl border border-gold/30 bg-gold/10 p-4 text-xs font-semibold text-navy">
              Dijital İmza Zaman Damgası: {new Date(signedAt).toLocaleString('tr-TR')}
            </div>
          ) : null}
        </Panel>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-7xl p-4 sm:p-6 space-y-6 overflow-x-hidden">
      <DocumentTitle title="İşveren Staj Değerlendirmesi" />

      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-gold">
              T.C. Konya Teknik Üniversitesi · Staj Komisyonu
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-navy mt-0.5">
              İşveren Staj Değerlendirme Formu
            </h1>
          </div>
          <Badge variant="success">Güvenli Bağlantı</Badge>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-gray-600">
          <div className="flex items-center gap-2 bg-gray-50 rounded-lg p-2.5">
            <User className="h-4 w-4 text-navy shrink-0" />
            <div>
              <span className="text-[10px] text-gray-400 block">Öğrenci</span>
              <strong className="text-navy">{context.data.studentName}</strong>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-gray-50 rounded-lg p-2.5">
            <Building className="h-4 w-4 text-navy shrink-0" />
            <div>
              <span className="text-[10px] text-gray-400 block">Firma / Kurum</span>
              <strong className="text-navy">{context.data.companyName}</strong>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-gray-50 rounded-lg p-2.5">
            <Calendar className="h-4 w-4 text-navy shrink-0" />
            <div>
              <span className="text-[10px] text-gray-400 block">Staj Tarih Aralığı</span>
              <strong className="text-navy">
                {context.data.startDate} — {context.data.endDate}
              </strong>
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/60 p-3.5 text-xs text-blue-900 flex items-start gap-2.5">
          <AlertCircle className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
          <div>
            <strong>Yasal Bilgilendirme:</strong> Değerlendirmeyi gönderdiğinizde öğrencinin sunduğu günlük kayıtlar işveren/kurum adına dijital olarak onaylanmış sayılır ve staj sicil fişi oluşturulur.
          </div>
        </div>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: DAILY LOGS ACCORDION (7 Cols) */}
        <div className="md:col-span-7 space-y-4">
          <Panel
            title={`Öğrenci Günlük Kayıtları (${logs.data?.length ?? 0} Gün)`}
            description="Öğrencinin her çalışma günü için sisteme işlediği iş ve teknik faaliyet raporları."
          >
            {logs.isLoading ? (
              <LoadingState label="Günlük kayıtlar yükleniyor" />
            ) : logs.isError ? (
              <ErrorState
                title="Günlük kayıtlar alınamadı"
                message={normalizeApiError(logs.error).message}
                onRetry={() => void logs.refetch()}
              />
            ) : logs.data?.length ? (
              <div className="space-y-2 mt-4">
                {logs.data.map((log, idx) => {
                  const isExpanded = Boolean(expandedLogs[idx])
                  const preview =
                    log.content.trim().length > 60
                      ? `${log.content.trim().slice(0, 60)}...`
                      : log.content.trim()
                  const formattedDate = new Date(log.logDate).toLocaleDateString('tr-TR', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                  })

                  return (
                    <div
                      key={log.logDate}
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
                            {log.content || 'Bu gün için herhangi bir açıklama kaydedilmemiştir.'}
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
                })}
              </div>
            ) : (
              <p className="text-sm text-gray-500 py-6 text-center">
                Henüz kayıtlı günlük rapor bulunmamaktadır.
              </p>
            )}
          </Panel>
        </div>

        {/* RIGHT COLUMN: STICKY EVALUATION FORM (5 Cols) */}
        <div className="md:col-span-5 md:sticky md:top-6 space-y-4">
          <Panel
            title="Stajyer Değerlendirme Formu"
            description="Lütfen tüm kriterleri ve yetkili amir adını eksiksiz doldurunuz."
          >
            <div className="space-y-4 mt-3">
              <Input
                label="Yetkili Amir Adı Soyadı"
                value={employerName}
                onChange={(e) => setEmployerName(e.target.value)}
                placeholder="Örn: Ahmet Yılmaz"
                required
              />

              <div className="space-y-3 pt-2 border-t border-gray-100">
                <span className="text-xs font-bold text-navy uppercase tracking-wider block">
                  Değerlendirme Kriterleri (A: Pekiyi — E: Yetersiz)
                </span>

                <div className="space-y-2.5">
                  {employerEvaluationCriteria.map(([key, label]) => (
                    <div key={key} className="flex flex-col gap-1">
                      <Select
                        label={label}
                        value={grades[key] ?? ''}
                        onChange={(e) => setGrades({ ...grades, [key]: e.target.value })}
                        options={[
                          { value: 'A', label: 'A — Pekiyi (5)' },
                          { value: 'B', label: 'B — İyi (4)' },
                          { value: 'C', label: 'C — Orta (3)' },
                          { value: 'D', label: 'D — Geçer (2)' },
                          { value: 'E', label: 'E — Yetersiz (1)' },
                        ]}
                        placeholder="Not seçiniz..."
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-gray-100">
                <Textarea
                  label="İşveren Genel Görüş ve Yorumları (İsteğe Bağlı)"
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="Öğrencinin kurumdaki performansı hakkında görüşleriniz..."
                  rows={3}
                />
              </div>

              {submitState === 'error' && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}

              {/* Submit Button Sticky within Panel */}
              <div className="pt-3 border-t border-gray-200">
                <Button
                  variant="primary"
                  className="w-full py-3 text-sm font-bold shadow-md"
                  loading={submitState === 'loading'}
                  disabled={!complete || !employerName.trim()}
                  onClick={() => void submit()}
                >
                  Değerlendirmeyi Gönder ve İmzala
                </Button>

                {!complete && (
                  <p className="text-[11px] text-gray-400 text-center mt-2">
                    Göndermek için tüm kriterlere not verilmeli ve yetkili adı girilmelidir.
                  </p>
                )}
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </main>
  )
}
