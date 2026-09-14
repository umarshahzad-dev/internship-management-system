import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import {
  ShieldCheck,
  ShieldAlert,
  Building2,
  GraduationCap,
  Clock,
} from 'lucide-react'
import { publicApi, normalizeApiError } from '../../../lib/api'
import { DocumentTitle } from '../../../routes/pages'
import { LoadingState, ErrorState } from '../../../components/ui'
import ktunLogo from '../../../assets/ktun-icon.png'

interface PublicVerificationResponse {
  valid: boolean
  university: string
  faculty: string
  department: string
  student: {
    name: string
    number: string
  }
  internship: {
    company: string
    startDate: string
    endDate: string
  }
  audit: {
    uuid: string
    studentDeclarationAt: string | null
    employerApprovalAt: string | null
    commissionApprovalAt: string | null
    finalizationAt: string | null
  }
}

export function PublicVerificationPage() {
  const params = useParams<{ internshipId?: string; id?: string }>()
  const internshipId = params.internshipId || params.id || ''

  const query = useQuery({
    queryKey: ['public-verification', internshipId],
    queryFn: async () => {
      const res = await publicApi.get<PublicVerificationResponse>(
        `/public/internship/${internshipId}/verify`,
      )
      return res.data
    },
    enabled: Boolean(internshipId),
  })

  if (query.isLoading) {
    return (
      <main className="mx-auto max-w-xl p-4 sm:p-6 min-h-[60vh] flex flex-col justify-center">
        <DocumentTitle title="Belge Doğrulama · KTÜN" />
        <LoadingState label="Dijital onay kaydı sorgulanıyor…" />
      </main>
    )
  }

  if (query.isError || !query.data) {
    return (
      <main className="mx-auto max-w-xl p-4 sm:p-6 min-h-[60vh] flex flex-col justify-center">
        <DocumentTitle title="Belge Doğrulanamadı · KTÜN" />
        <ErrorState
          title="Belge Doğrulanamadı"
          message={normalizeApiError(query.error).message || 'Kayıt bulunamadı veya geçersiz.'}
          onRetry={() => void query.refetch()}
        />
      </main>
    )
  }

  const raw = query.data as any
  const isValid = raw.valid ?? raw.isValid ?? false
  const studentName = raw.student?.name ?? raw.studentName ?? ''
  const studentNumber = raw.student?.number ?? raw.studentNumber ?? ''
  const companyName = raw.internship?.company ?? raw.companyName ?? ''
  const startDate = raw.internship?.startDate ?? raw.startDate ?? ''
  const endDate = raw.internship?.endDate ?? raw.endDate ?? ''
  const university = raw.university ?? 'Konya Teknik Üniversitesi'
  const faculty = raw.faculty ?? 'Mühendislik ve Doğa Bilimleri Fakültesi'
  const department = raw.department ?? 'Bölüm Başkanlığı'
  const audit = raw.audit ?? {
    uuid: raw.internshipId ?? '',
    studentDeclarationAt: null,
    employerApprovalAt: raw.employerApprovalTimestamp ?? null,
    commissionApprovalAt: raw.commissionApprovalTimestamp ?? null,
    finalizationAt: raw.employerLogsApprovedAt ?? null,
  }

  return (
    <main className="mx-auto max-w-xl p-4 sm:p-6">
      <DocumentTitle title={`Doğrulama Sonucu${studentName ? ` · ${studentName}` : ''}`} />

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-lg">
        {/* Header */}
        <div className="bg-navy p-6 text-white text-center sm:text-left flex flex-col sm:flex-row items-center gap-4">
          <img
            src={ktunLogo}
            alt="KTÜN Logo"
            className="h-16 w-16 object-contain rounded-full bg-white/10 p-1"
          />
          <div>
            <h1 className="text-lg font-extrabold tracking-wide uppercase">
              {university}
            </h1>
            <p className="text-xs text-white/80">{faculty}</p>
            <p className="text-xs text-white/60 font-medium">{department}</p>
          </div>
        </div>

        {/* Verification Status Banner */}
        <div className="p-6 border-b border-gray-100">
          <div
            className={`flex items-center gap-3 p-4 rounded-xl border ${
              isValid
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red/10 border-red/20 text-red'
            }`}
          >
            {isValid ? (
              <ShieldCheck className="h-8 w-8 text-emerald-600 shrink-0" />
            ) : (
              <ShieldAlert className="h-8 w-8 text-red shrink-0" />
            )}
            <div>
              <span
                className={`inline-block rounded-md px-2.5 py-0.5 text-xs font-extrabold tracking-wider ${
                  isValid
                    ? 'bg-emerald-600 text-white'
                    : 'bg-red text-white'
                }`}
              >
                {isValid ? <span>DOĞRULANDI</span> : <span>DOĞRULANAMADI</span>}
              </span>
              <p className="mt-1 text-xs text-gray-600 leading-relaxed">
                {isValid
                  ? 'Bu belge Konya Teknik Üniversitesi Staj Yönetim Sistemi tarafından dijital olarak imzalandı ve doğrulanmıştır.'
                  : 'Belirtilen staj kaydı henüz onaylanmamış veya geçersizdir.'}
              </p>
            </div>
          </div>
        </div>

        {/* Details Grid */}
        <div className="p-6 space-y-5 text-sm">
          {/* Student */}
          <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-navy uppercase tracking-wider mb-2">
              <GraduationCap className="h-4 w-4" />
              <span>Öğrenci Bilgileri</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-gray-500">Adı Soyadı:</span>
                <p className="font-semibold text-gray-900 text-sm">{studentName || '—'}</p>
              </div>
              <div>
                <span className="text-gray-500">Öğrenci No:</span>
                <p className="font-mono font-semibold text-gray-900 text-sm">{studentNumber || '—'}</p>
              </div>
            </div>
          </div>

          {/* Internship & Company */}
          <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-navy uppercase tracking-wider mb-2">
              <Building2 className="h-4 w-4" />
              <span>Staj Yeri ve Tarihleri</span>
            </div>
            <div className="space-y-2 text-xs">
              <div>
                <span className="text-gray-500">İş Yeri / Kurum:</span>
                <p className="font-semibold text-gray-900 text-sm">{companyName || '—'}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-gray-200/50">
                <div>
                  <span className="text-gray-500">Başlangıç:</span>
                  <p className="font-semibold text-gray-900">{startDate || '—'}</p>
                </div>
                <div>
                  <span className="text-gray-500">Bitiş:</span>
                  <p className="font-semibold text-gray-900">{endDate || '—'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Audit Timestamps */}
          <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-navy uppercase tracking-wider mb-3">
              <Clock className="h-4 w-4" />
              <span>Dijital Onay Zaman Çizelgesi</span>
            </div>
            <div className="space-y-2 text-xs divide-y divide-gray-100">
              <div className="flex items-center justify-between py-1.5">
                <span className="text-gray-600">Öğrenci Beyan Zamanı:</span>
                <span className="font-mono text-gray-900">
                  {audit.studentDeclarationAt
                    ? new Date(audit.studentDeclarationAt).toLocaleString('tr-TR')
                    : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-gray-600">İşveren Onay Zamanı:</span>
                <span className="font-mono text-gray-900">
                  {audit.employerApprovalAt
                    ? new Date(audit.employerApprovalAt).toLocaleString('tr-TR')
                    : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-gray-600">Komisyon Onay Zamanı:</span>
                <span className="font-mono text-gray-900">
                  {audit.commissionApprovalAt
                    ? new Date(audit.commissionApprovalAt).toLocaleString('tr-TR')
                    : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-gray-600">Kesinleşme Zamanı:</span>
                <span className="font-mono text-gray-900">
                  {audit.finalizationAt
                    ? new Date(audit.finalizationAt).toLocaleString('tr-TR')
                    : '—'}
                </span>
              </div>
            </div>
          </div>

          {/* Verification UUID */}
          <div className="pt-2 text-center text-[11px] text-gray-400 font-mono">
            Doğrulama Kimliği (UUID): {audit.uuid}
          </div>
        </div>
      </div>
    </main>
  )
}
