import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  FileDown,
  AlertTriangle,
  RotateCw,
  ArrowLeft,
  XCircle,
  CheckCircle2,
  Clock,
} from 'lucide-react'
import { DocumentTitle } from '../../../routes/pages'
import { DocumentPreviewModal, useToast } from '../../../components/ui'
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog'
import { PipelineTracker } from '../components/PipelineTracker'
import { MasterDetailLogbook } from '../components/MasterDetailLogbook'
import type { StudentInternshipDetail } from '../types'
import {
  fetchStudentInternshipDetail,
  fetchStudentInternshipDocument,
  resendStudentEmployerLink,
  withdrawStudentInternship,
} from '../api/internship-detail'

export function StudentInternshipDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { addToast } = useToast()
  const queryClient = useQueryClient()

  const [showWithdrawConfirm, setShowWithdrawConfirm] = useState(false)
  const [previewDocument, setPreviewDocument] = useState<{ endpoint: string; filename: string } | null>(null)

  const { data: internship, isLoading, isError, error, refetch } = useQuery<StudentInternshipDetail>({
    queryKey: ['student', 'internship', id],
    queryFn: async () => {
      if (!id) throw new Error('ID is required')
      return fetchStudentInternshipDetail(id)
    },
    enabled: Boolean(id),
  })

  // Withdraw Mutation
  const withdrawMutation = useMutation({
    mutationFn: async () => {
      if (!id) return
      await withdrawStudentInternship(id)
    },
    onSuccess: () => {
      addToast({ variant: 'success', title: 'Staj başvurunuz başarıyla geri çekildi.' })
      setShowWithdrawConfirm(false)
      void queryClient.invalidateQueries({ queryKey: ['student'] })
      navigate('/student/dashboard')
    },
    onError: (err: { message?: string } | Error) => {
      addToast({ variant: 'error', title: err.message || 'Başvuru geri çekilemedi.' })
    },
  })

  // Resend Employer Link Mutation
  const resendLinkMutation = useMutation({
    mutationFn: async () => {
      if (!id) return
      await resendStudentEmployerLink(id)
    },
    onSuccess: () => {
      addToast({
        variant: 'success',
        title: 'İşveren değerlendirme bağlantısı başarıyla tekrar gönderildi.',
      })
      void refetch()
    },
    onError: (err: { message?: string } | Error) => {
      addToast({ variant: 'error', title: err.message || 'Bağlantı yenilenemedi.' })
    },
  })

  const downloadPdf = async (endpoint: string, defaultFilename: string) => {
    try {
      const blob = await fetchStudentInternshipDocument(endpoint)
      const url = window.URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', defaultFilename)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch {
      window.open(`/api/v1${endpoint}`, '_blank')
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-gray-200 bg-white">
        <div className="flex items-center gap-3 text-sm text-gray-500">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-navy border-t-transparent" />
          Staj detayları yükleniyor...
        </div>
      </div>
    )
  }

  if (isError) {
    const errorMsg =
      (error as { response?: { data?: { error?: { message?: string }; message?: string } } })?.response?.data?.error?.message ||
      (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
      (error as Error)?.message ||
      'Bu stajın tarihleri geçersiz. Komisyonla iletişime geçin.'
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-amber-200">
        <AlertTriangle className="h-8 w-8 text-amber-500 mx-auto mb-2" />
        <p className="text-sm font-semibold text-gray-800">{errorMsg}</p>
        <p className="text-xs text-gray-500 mt-1">Lütfen staj komisyonuyla iletişime geçin.</p>
        <button
          type="button"
          onClick={() => navigate('/student/internships')}
          className="mt-4 px-4 py-2 rounded-xl bg-navy text-white text-xs font-bold"
        >
          Stajlarıma Dön
        </button>
      </div>
    )
  }

  if (!internship) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-gray-200">
        <p className="text-sm text-gray-500">Staj kaydı bulunamadı.</p>
        <button
          type="button"
          onClick={() => navigate('/student/internships')}
          className="mt-4 px-4 py-2 rounded-xl bg-navy text-white text-xs font-bold"
        >
          Stajlarıma Dön
        </button>
      </div>
    )
  }

  const isPendingCommission = internship.status === 'PENDING_COMMISSION'
  const isRevision = internship.status === 'REVISION_REQUESTED'
  const isOngoing = internship.status === 'ONGOING'
  const isPendingEvaluation =
    internship.status === 'PENDING_EVALUATION' || internship.status === 'EVALUATION'
  const isCompleted = internship.status === 'COMPLETED'
  const isRejected = internship.status === 'REJECTED'

  return (
    <div className="space-y-6">
      <DocumentTitle title={`${internship.company?.name || 'Staj'} Detayı`} />

      {/* Invalid Dates Alert Banner */}
      {internship.hasInvalidDates && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold text-amber-900">Geçersiz Staj Tarihleri</h4>
            <p className="text-xs text-amber-700 mt-0.5">
              Bu stajın tarih aralığı geçersiz (başlangıç tarihi bitiş tarihinden sonra). Lütfen staj komisyonuyla iletişime geçin.
            </p>
          </div>
        </div>
      )}

      {/* Back button */}
      <button
        type="button"
        onClick={() => navigate('/student/internships')}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-navy transition"
      >
        <ArrowLeft className="h-4 w-4" />
        Staj Listesine Dön
      </button>

      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-gray-100 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-navy">{internship.company?.name}</h1>
              {internship.company?.isVerified && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                  Doğrulanmış
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {internship.company?.city} · {internship.company?.industry}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Action buttons: PDFs */}
            <button
              type="button"
              id="download-basvuru-btn"
              onClick={() =>
                downloadPdf(
                  `/student/internships/${internship.id}/documents/basvuru-formu`,
                  'basvuru-formu.pdf',
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 text-xs font-bold text-navy hover:bg-gray-50 transition shadow-sm"
            >
              <FileDown className="h-3.5 w-3.5" />
              Başvuru Formu
            </button>
            <button type="button" onClick={() => setPreviewDocument({ endpoint: `/student/internships/${internship.id}/documents/basvuru-formu`, filename: 'basvuru-formu.pdf' })} className="inline-flex items-center rounded-xl border border-navy/20 px-2 py-2 text-[11px] font-bold text-navy hover:bg-navy/5">Görüntüle</button>

            <button
              type="button"
              id="download-zorunlu-staj-btn"
              onClick={() =>
                downloadPdf(
                  `/student/internships/${internship.id}/documents/zorunlu-staj-belgesi`,
                  'zorunlu-staj-belgesi.pdf',
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 text-xs font-bold text-navy hover:bg-gray-50 transition shadow-sm"
            >
              <FileDown className="h-3.5 w-3.5" />
              Zorunlu Staj Belgesi
            </button>
            <button type="button" onClick={() => setPreviewDocument({ endpoint: `/student/internships/${internship.id}/documents/zorunlu-staj-belgesi`, filename: 'zorunlu-staj-belgesi.pdf' })} className="inline-flex items-center rounded-xl border border-navy/20 px-2 py-2 text-[11px] font-bold text-navy hover:bg-navy/5">Görüntüle</button>

            {(isPendingEvaluation || isCompleted) && (
              <>
                <button
                type="button"
                id="download-staj-defteri-btn"
                onClick={() =>
                  downloadPdf(
                    `/student/internships/${internship.id}/documents/staj-defteri`,
                    'staj-defteri.pdf',
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-300 bg-emerald-50 text-xs font-bold text-emerald-900 hover:bg-emerald-100 transition shadow-sm"
              >
                <FileDown className="h-3.5 w-3.5 text-emerald-700" />
                Staj Defteri PDF
                </button>
                <button type="button" onClick={() => setPreviewDocument({ endpoint: `/student/internships/${internship.id}/documents/staj-defteri`, filename: 'staj-defteri.pdf' })} className="inline-flex items-center rounded-xl border border-emerald-300 px-2 py-2 text-[11px] font-bold text-emerald-900 hover:bg-emerald-100">Görüntüle</button>
              </>
            )}

            {isCompleted && (
              <>
                <button
                type="button"
                id="download-sicil-fisi-btn"
                onClick={() =>
                  downloadPdf(
                    `/student/internships/${internship.id}/documents/sicil-fisi`,
                    'sicil-fisi.pdf',
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-300 bg-blue-50 text-xs font-bold text-blue-900 hover:bg-blue-100 transition shadow-sm"
              >
                <FileDown className="h-3.5 w-3.5 text-blue-700" />
                Sicil Fişi PDF
                </button>
                <button type="button" onClick={() => setPreviewDocument({ endpoint: `/student/internships/${internship.id}/documents/sicil-fisi`, filename: 'sicil-fisi.pdf' })} className="inline-flex items-center rounded-xl border border-blue-300 px-2 py-2 text-[11px] font-bold text-blue-900 hover:bg-blue-100">Görüntüle</button>
              </>
            )}
          </div>
        </div>

        {/* Metadata Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <span className="text-gray-400 font-medium">Tarih Aralığı:</span>
            <p className="font-bold text-gray-800 mt-0.5">
              {new Date(internship.startDate).toLocaleDateString('tr-TR')} –{' '}
              {new Date(internship.endDate).toLocaleDateString('tr-TR')}
            </p>
          </div>

          <div>
            <span className="text-gray-400 font-medium">Hesaplanan İş Günü:</span>
            <p className="font-bold text-gray-800 mt-0.5">{internship.totalWorkingDays} Gün</p>
          </div>

          <div>
            <span className="text-gray-400 font-medium">Kurum Yetkilisi:</span>
            <p className="font-bold text-gray-800 mt-0.5">
              {internship.supervisor?.fullName} ({internship.supervisor?.title})
            </p>
          </div>

          <div>
            <span className="text-gray-400 font-medium">Çalışma Şekli:</span>
            <p className="font-bold text-gray-800 mt-0.5">
              {internship.isRemote ? 'Uzaktan / Hibrit' : 'Yüz Yüze'}
            </p>
          </div>
        </div>
      </div>
      <DocumentPreviewModal
        open={Boolean(previewDocument)}
        onClose={() => setPreviewDocument(null)}
        documentUrl={previewDocument?.endpoint || ''}
        filename={previewDocument?.filename || 'belge'}
        mimeType="application/pdf"
      />

      {/* Pipeline Tracker */}
      <PipelineTracker status={internship.status} />

      {/* STATE-SPECIFIC INTERFACES */}

      {/* 1. If PENDING_COMMISSION: Read-only summary + Withdraw Button */}
      {isPendingCommission && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-gray-200 shadow-sm">
          <div>
            <h3 className="text-sm font-bold text-navy">Başvuru İncelemede</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Başvurunuz komisyon onayındadır. Karar verilmeden önce başvurunuzu geri çekebilirsiniz.
            </p>
          </div>

          <button
            type="button"
            id="withdraw-application-btn"
            disabled={withdrawMutation.isPending}
            onClick={() => setShowWithdrawConfirm(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-rose-300 bg-rose-50 text-xs font-bold text-rose-800 hover:bg-rose-100 transition shadow-sm shrink-0"
          >
            <XCircle className="h-4 w-4 text-rose-600" />
            Başvuruyu Geri Çek
          </button>
        </div>
      )}

      {/* 2. If REVISION_REQUESTED on application: revision note + button to edit wizard */}
      {isRevision && (
        <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 shadow-sm space-y-3">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-bold text-rose-950">Komisyon Revizyon İstedi</h4>
                <p className="text-xs text-rose-800 mt-0.5">
                  Başvurunuzda düzeltilmesi gereken hususlar mevcuttur.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate(`/student/apply?id=${internship.id}`)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-700 text-white text-xs font-bold hover:bg-rose-800 transition shadow-sm shrink-0"
            >
              Başvuruyu Düzenle
            </button>
          </div>

          {internship.academicNote && (
            <div className="p-3 rounded-xl bg-white border border-rose-200 text-xs text-rose-900">
              <span className="font-bold">Komisyon Notu:</span> {internship.academicNote}
            </div>
          )}
        </div>
      )}

      {/* 3. If ONGOING, PENDING_EVALUATION, or COMPLETED: Master-Detail Logbook Interface */}
      {(isOngoing || isPendingEvaluation || isCompleted) && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-navy">Staj Günlüğü & Defteri</h2>
            {isPendingEvaluation && (
              <span className="text-xs font-semibold text-amber-800 px-3 py-1 rounded-full bg-amber-100">
                Defter Kilitli — İşveren Değerlendirmesi Bekleniyor
              </span>
            )}
          </div>

          <MasterDetailLogbook
            internshipId={internship.id}
            status={internship.status}
            onSubmitted={() => void refetch()}
          />
        </div>
      )}

      {/* 4. If PENDING_EVALUATION: Employer Evaluation Card & Resend Token Button */}
      {isPendingEvaluation && (
        <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
            <div>
              <h3 className="text-base font-bold text-navy">İşveren Değerlendirme Süreci</h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Staj defteriniz tamamlandıktan sonra kurum yetkilinize değerlendirme bağlantısı gönderilmiştir.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-gray-500">Durum:</span>
              {internship.employerEvaluationStatus === 'SUBMITTED' ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Onaylandı
                </span>
              ) : internship.employerEvaluationStatus === 'EXPIRED' ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Süresi Doldu
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                  <Clock className="h-3.5 w-3.5" />
                  Bekliyor
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-gray-600">
            <div>
              <p>
                <span className="font-semibold text-gray-800">Yetkili E-posta:</span>{' '}
                {internship.company?.contactEmail}
              </p>
              {internship.employerTokenExpiresAt && (
                <p className="mt-1">
                  <span className="font-semibold text-gray-800">Bağlantı Geçerlilik Tarihi:</span>{' '}
                  {new Date(internship.employerTokenExpiresAt).toLocaleString('tr-TR')}
                </p>
              )}
            </div>

            {/* Resend button if expired or waiting */}
            <button
              type="button"
              id="resend-employer-link-btn"
              disabled={resendLinkMutation.isPending}
              onClick={() => resendLinkMutation.mutate()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-navy/30 bg-white text-navy font-bold text-xs hover:bg-navy/5 transition shadow-sm shrink-0"
            >
              <RotateCw
                className={`h-3.5 w-3.5 ${resendLinkMutation.isPending ? 'animate-spin' : ''}`}
              />
              Değerlendirme Linkini Yeniden Gönder
            </button>
          </div>
        </div>
      )}

      {/* 5. If COMPLETED: Final Result, Employer Grades, Academic Outcome */}
      {isCompleted && (
        <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-6">
          <div className="border-b border-gray-100 pb-4">
            <h3 className="text-base font-bold text-navy">Staj Sonuç Raporu</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Stajınız akademik komisyon ve kurum yetkiliniz tarafından incelenmiş ve sonuçlandırılmıştır.
            </p>
          </div>

          {/* Academic Pass/Fail */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-emerald-50 border border-emerald-200">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 text-emerald-700" />
              <div>
                <p className="text-sm font-bold text-emerald-950">Komisyon Kararı: BAŞARILI (PASS)</p>
                {internship.academicFinalizedAt && (
                  <p className="text-xs text-emerald-800 mt-0.5">
                    Onay Tarihi: {new Date(internship.academicFinalizedAt).toLocaleDateString('tr-TR')}
                  </p>
                )}
              </div>
            </div>
            {internship.academicNote && (
              <p className="text-xs text-emerald-900 font-medium italic">
                "{internship.academicNote}"
              </p>
            )}
          </div>

          {/* Employer Grades */}
          {internship.employerEvaluation && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">
                İşveren Değerlendirme Notları
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {Object.entries(internship.employerEvaluation.grades || {}).map(([key, score]) => (
                  <div key={key} className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                    <span className="text-[11px] text-gray-500 font-medium capitalize">
                      {key.replace(/_/g, ' ')}
                    </span>
                    <p className="text-base font-bold text-navy mt-1">{score} / 100</p>
                  </div>
                ))}
              </div>
              {internship.employerEvaluation.comments && (
                <div className="mt-3 p-3.5 rounded-xl bg-gray-50 border border-gray-100 text-xs text-gray-700">
                  <span className="font-bold text-navy">İşveren Görüşü:</span>{' '}
                  {internship.employerEvaluation.comments}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 6. If REJECTED: Read-only + rejection reason + "Yeni Staj Başlat" button */}
      {isRejected && (
        <div className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-4">
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3">
            <XCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-bold text-rose-950">Komisyon Kararı: BAŞARISIZ (REJECTED)</h4>
              <p className="text-xs text-rose-800 mt-1">
                {internship.academicNote || 'Staj başvurunuz veya defteriniz komisyonca reddedilmiştir.'}
              </p>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={() => navigate('/student/apply')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy text-white text-xs font-bold hover:bg-navy-light transition shadow-sm"
            >
              Yeni Staj Başlat
            </button>
          </div>
        </div>
      )}

      {/* Withdraw Confirm Dialog */}
      <ConfirmDialog
        open={showWithdrawConfirm}
        title="Başvuruyu Geri Çek"
        description="Staj başvurunuzu geri çekmek istediğinizden emin misiniz? Başvurunuz iptal edilecek ve yeni bir başvuru oluşturabileceksiniz."
        confirmLabel="Evet, Geri Çek"
        cancelLabel="Vazgeç"
        variant="danger"
        loading={withdrawMutation.isPending}
        onConfirm={() => withdrawMutation.mutate()}
        onCancel={() => setShowWithdrawConfirm(false)}
      />
    </div>
  )
}
