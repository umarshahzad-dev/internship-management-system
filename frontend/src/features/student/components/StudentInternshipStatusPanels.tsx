import { AlertTriangle, CheckCircle2, Clock, RotateCw, XCircle } from 'lucide-react'
import { MasterDetailLogbook } from './MasterDetailLogbook'
import { StudentInternshipCompletedReport } from './StudentInternshipCompletedReport'
import type { StudentInternshipDetail } from '../types'

interface StudentInternshipStatusPanelsProps {
  internship: StudentInternshipDetail
  isWithdrawing: boolean
  isResendingEmployerLink: boolean
  onWithdraw: () => void
  onEditApplication: () => void
  onStartNewInternship: () => void
  onResendEmployerLink: () => void
  onLogbookSubmitted: () => void
}

export function StudentInternshipStatusPanels({
  internship,
  isWithdrawing,
  isResendingEmployerLink,
  onWithdraw,
  onEditApplication,
  onStartNewInternship,
  onResendEmployerLink,
  onLogbookSubmitted,
}: StudentInternshipStatusPanelsProps) {
  const isPendingCommission = internship.status === 'PENDING_COMMISSION'
  const isRevision = internship.status === 'REVISION_REQUESTED'
  const isApprovedPendingSgk = internship.status === 'APPROVED_PENDING_SGK'
  const isOngoing = internship.status === 'ONGOING'
  const isLogbookRevision = isOngoing && Boolean(internship.isLogbookRevision)
  const isPendingEvaluation = internship.status === 'PENDING_EVALUATION'
  const isEvaluation = internship.status === 'EVALUATION'
  const isInEvaluation = isPendingEvaluation || isEvaluation
  const isCompleted = internship.status === 'COMPLETED'
  const isWithdrawn = internship.status === 'WITHDRAWN'
  const isRejected = internship.status === 'REJECTED'

  return (
    <>
      {isApprovedPendingSgk && (
        <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 shadow-sm space-y-2">
          <h3 className="text-sm font-bold text-amber-950">
            {internship.sgkStatus === 'ACTIVE'
              ? 'SGK Girişiniz Tamamlandı — Başlangıç Tarihi Bekleniyor'
              : 'Komisyon Onayladı — SGK İşlemi Bekleniyor'}
          </h3>
          <p className="text-xs text-amber-800">
            {internship.sgkStatus === 'ACTIVE'
              ? 'SGK kaydınız aktiftir. Stajınız başlangıç tarihinde otomatik olarak aktif (ONGOING) aşamasına geçecektir.'
              : 'Komisyon onayınız tamamlanmıştır. İdari birim SGK giriş işlemlerini tamamladıktan sonra staj başlangıç tarihinde günlüğünüz açılacaktır.'}
          </p>
        </div>
      )}

      {isWithdrawn && (
        <div className="p-5 rounded-2xl bg-gray-50 border border-gray-200 shadow-sm">
          <h3 className="text-sm font-bold text-gray-800">Başvuru Geri Çekildi</h3>
          <p className="text-xs text-gray-600 mt-0.5">
            Bu staj başvurusu geri çekilmiştir. İsterseniz yeni bir başvuru oluşturabilirsiniz.
          </p>
        </div>
      )}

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
            disabled={isWithdrawing}
            onClick={onWithdraw}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-rose-300 bg-rose-50 text-xs font-bold text-rose-800 hover:bg-rose-100 transition shadow-sm shrink-0"
          >
            <XCircle className="h-4 w-4 text-rose-600" />
            Başvuruyu Geri Çek
          </button>
        </div>
      )}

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
              onClick={onEditApplication}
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

      {(isOngoing || isInEvaluation || isCompleted) && (
        <div className="space-y-4">
          {isLogbookRevision && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 shadow-sm space-y-2">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-bold text-amber-950">
                    Staj Defteri İçin Düzeltme İstendi
                  </h4>
                  <p className="text-xs text-amber-800 mt-0.5">
                    Yalnızca revizyon için işaretlenen günlük kayıtlarınızı güncelleyip defteri tekrar gönderebilirsiniz.
                  </p>
                </div>
              </div>
              {(internship.logbookRevisionReason || internship.academicNote) && (
                <div className="p-3 rounded-xl bg-white border border-amber-200 text-xs text-amber-900">
                  <span className="font-bold">Düzeltme Gerekçesi:</span>{' '}
                  {internship.logbookRevisionReason || internship.academicNote}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-navy">Staj Günlüğü & Defteri</h2>
            {isInEvaluation && (
              <span className="text-xs font-semibold text-amber-800 px-3 py-1 rounded-full bg-amber-100">
                Defter Kilitli — İşveren Değerlendirmesi Bekleniyor
              </span>
            )}
          </div>

          <MasterDetailLogbook
            internshipId={internship.id}
            status={internship.status}
            isLogbookRevision={isLogbookRevision}
            onSubmitted={onLogbookSubmitted}
          />
        </div>
      )}

      {isInEvaluation && (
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

            {isPendingEvaluation && (
              <button
                type="button"
                id="resend-employer-link-btn"
                disabled={isResendingEmployerLink}
                onClick={onResendEmployerLink}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-navy/30 bg-white text-navy font-bold text-xs hover:bg-navy/5 transition shadow-sm shrink-0"
              >
                <RotateCw
                  className={`h-3.5 w-3.5 ${isResendingEmployerLink ? 'animate-spin' : ''}`}
                />
                Değerlendirme Linkini Yeniden Gönder
              </button>
            )}
          </div>
        </div>
      )}

      {isCompleted && <StudentInternshipCompletedReport internship={internship} />}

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
              onClick={onStartNewInternship}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy text-white text-xs font-bold hover:bg-navy-light transition shadow-sm"
            >
              Yeni Staj Başlat
            </button>
          </div>
        </div>
      )}
    </>
  )
}
