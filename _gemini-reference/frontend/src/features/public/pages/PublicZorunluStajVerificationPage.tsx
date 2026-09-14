import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import {
  ShieldCheck,
  ShieldAlert,
  GraduationCap,
  Building2,
} from 'lucide-react'
import { publicApi, normalizeApiError } from '../../../lib/api'
import { DocumentTitle } from '../../../routes/pages'
import { LoadingState, ErrorState } from '../../../components/ui'
import ktunLogo from '../../../assets/ktun-icon.png'

interface PublicZorunluStajVerificationResponse {
  studentId: string
  studentName: string
  studentNumber: string | null
  department: string
  departmentId: string | null
  university: string
  universityName: string
  faculty: string
  isValid: boolean
}

export function PublicZorunluStajVerificationPage() {
  const params = useParams<{ studentId?: string }>()
  const studentId = params.studentId || ''

  const query = useQuery({
    queryKey: ['public-zorunlu-staj-verification', studentId],
    queryFn: async () => {
      const res = await publicApi.get<PublicZorunluStajVerificationResponse>(
        `/public/internship/student/${studentId}/verify`,
      )
      return res.data
    },
    enabled: Boolean(studentId),
    retry: false,
  })

  if (query.isLoading) {
    return (
      <main className="mx-auto max-w-xl p-4 sm:p-6 min-h-[60vh] flex flex-col justify-center">
        <DocumentTitle title="Belge Doğrulama · KTÜN" />
        <LoadingState label="Zorunlu staj belgesi onay kaydı sorgulanıyor…" />
      </main>
    )
  }

  if (query.isError || !query.data) {
    return (
      <main className="mx-auto max-w-xl p-4 sm:p-6 min-h-[60vh] flex flex-col justify-center">
        <DocumentTitle title="Belge Doğrulanamadı · KTÜN" />
        <ErrorState
          title="Belge Doğrulanamadı"
          message={normalizeApiError(query.error).message || 'Öğrenci veya zorunlu staj belgesi kaydı bulunamadı.'}
          onRetry={() => void query.refetch()}
        />
      </main>
    )
  }

  const raw = query.data
  const isValid = raw.isValid ?? true
  const studentName = raw.studentName ?? ''
  const studentNumber = raw.studentNumber ?? ''
  const university = raw.universityName || raw.university || 'Konya Teknik Üniversitesi'
  const faculty = raw.faculty || 'Mühendislik ve Doğa Bilimleri Fakültesi'
  const department = raw.department || 'Bölüm Başkanlığı'

  return (
    <main className="mx-auto max-w-xl p-4 sm:p-6">
      <DocumentTitle title={`Zorunlu Staj Doğrulama · ${studentName}`} />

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
                  ? 'Bu Zorunlu Staj Belgesi Konya Teknik Üniversitesi tarafından dijital olarak doğrulanmıştır.'
                  : 'Belirtilen zorunlu staj belgesi kaydı geçersizdir.'}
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

          {/* Department */}
          <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-navy uppercase tracking-wider mb-2">
              <Building2 className="h-4 w-4" />
              <span>Akademik Birim</span>
            </div>
            <div className="space-y-1 text-xs">
              <div>
                <span className="text-gray-500">Bölüm:</span>
                <p className="font-semibold text-gray-900 text-sm">{department || '—'}</p>
              </div>
              <div>
                <span className="text-gray-500">Fakülte:</span>
                <p className="font-medium text-gray-700 text-xs">{faculty}</p>
              </div>
            </div>
          </div>

          {/* Verification UUID */}
          <div className="pt-2 text-center text-[11px] text-gray-400 font-mono">
            Öğrenci Doğrulama Kimliği: {studentId}
          </div>
        </div>
      </div>
    </main>
  )
}
export default PublicZorunluStajVerificationPage
