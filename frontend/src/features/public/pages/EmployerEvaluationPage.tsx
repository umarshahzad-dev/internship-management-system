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
import { normalizeApiError } from '../../../lib/api'
import { DocumentTitle } from '../../../routes/pages'
import { employerEvaluationCriteria } from '../../academic/model/evaluation-criteria'
import { EmployerDailyLogsPanel } from '../components/EmployerDailyLogsPanel'
import {
  fetchEmployerDailyLogs,
  fetchEmployerEvaluationContext,
  submitEmployerEvaluation,
} from '../api/employer'
import {
  CheckCircle2,
  Calendar,
  Building,
  User,
  AlertCircle,
} from 'lucide-react'

export function EmployerEvaluationPage() {
  const { token = '' } = useParams<{ token: string }>()
  const [employerName, setEmployerName] = useState('')
  const [comments, setComments] = useState('')
  const [grades, setGrades] = useState<Record<string, string>>({})
  const [submitState, setSubmitState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [submitError, setSubmitError] = useState('')
  const [signedAt, setSignedAt] = useState<string | null>(null)

  const context = useQuery({
    queryKey: ['public-employer-evaluation', token],
    queryFn: () => fetchEmployerEvaluationContext(token),
    enabled: Boolean(token),
  })

  const logs = useQuery({
    queryKey: ['public-employer-daily-logs', token],
    queryFn: () => fetchEmployerDailyLogs(token),
    enabled: Boolean(token),
  })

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
          <EmployerDailyLogsPanel
            logs={logs.data}
            isLoading={logs.isLoading}
            isError={logs.isError}
            error={logs.error}
            onRetry={() => void logs.refetch()}
          />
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
