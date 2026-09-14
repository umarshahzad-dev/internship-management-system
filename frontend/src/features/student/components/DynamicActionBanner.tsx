import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  FileUp,
  Clock,
  BookOpen,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Send,
  AlertCircle,
} from 'lucide-react'
import type { NextActionType } from '../types'

interface DynamicActionBannerProps {
  internshipId: string
  nextAction: NextActionType
  revisionNote?: string | null
}

export function DynamicActionBanner({
  internshipId,
  nextAction,
  revisionNote,
}: DynamicActionBannerProps) {
  const navigate = useNavigate()

  switch (nextAction) {
    case 'UPLOAD_DOCUMENTS':
      return (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-2xl bg-amber-50 border border-amber-200 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-amber-100 text-amber-800 shrink-0 mt-0.5">
              <FileUp className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-base font-bold text-amber-950">Gerekli Evrakları Tamamlayınız</h4>
              <p className="text-xs text-amber-800 mt-1">
                Staj başvurunuz taslak halindedir. Başvurunuzu staj komisyonuna iletmek için gerekli belgeleri yükleyip teslim ediniz.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/student/apply?id=${internshipId}`)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-700 text-white text-sm font-semibold hover:bg-amber-800 transition shadow-sm shrink-0"
          >
            Evrakları Yükle / Düzenle
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )

    case 'WAIT_FOR_COMMISSION':
      return (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-2xl bg-blue-50 border border-blue-200 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-blue-100 text-blue-800 shrink-0 mt-0.5">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-base font-bold text-blue-950">Komisyon İncelemesi Devam Ediyor</h4>
              <p className="text-xs text-blue-800 mt-1">
                Staj başvurunuz akademik staj komisyonuna başarıyla teslim edilmiştir. İnceleme tamamlandığında durumunuz güncellenecektir.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/student/internships/${internshipId}`)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-blue-300 bg-white text-blue-900 text-sm font-semibold hover:bg-blue-50 transition shadow-sm shrink-0"
          >
            Başvuru Detayını Gör
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )

    case 'WAIT_FOR_SGK':
      return (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-2xl bg-indigo-50 border border-indigo-200 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-100 text-indigo-800 shrink-0 mt-0.5">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-base font-bold text-indigo-950">SGK İşe Giriş Bildirgesi Hazırlanıyor</h4>
              <p className="text-xs text-indigo-800 mt-1">
                Başvurunuz komisyon tarafından onaylandı. İdari personel SGK işlemlerinizi yürütmektedir.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/student/internships/${internshipId}`)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-indigo-300 bg-white text-indigo-900 text-sm font-semibold hover:bg-indigo-50 transition shadow-sm shrink-0"
          >
            Staj Durumunu İncele
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )

    case 'START_LOGGING':
      return (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-2xl bg-emerald-50 border border-emerald-200 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-800 shrink-0 mt-0.5">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-base font-bold text-emerald-950">Stajınız Aktif — Günlüklerinizi Giriniz</h4>
              <p className="text-xs text-emerald-800 mt-1">
                Staj süreciniz devam etmektedir. Her iş günü için yaptığınız çalışmaları ve departman bilgilerini günlüğe kaydediniz.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/student/internships/${internshipId}`)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition shadow-sm shrink-0"
          >
            Günlükleri Doldur
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )

    case 'LOGBOOK_READY':
      return (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-2xl bg-purple-50 border border-purple-200 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-purple-100 text-purple-800 shrink-0 mt-0.5">
              <Send className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-base font-bold text-purple-950">Tüm Günler Dolduruldu — Defteri Gönderiniz</h4>
              <p className="text-xs text-purple-800 mt-1">
                Tüm zorunlu iş günleri dolduruldu. Defterinizi onaylayıp işveren değerlendirmesine ve komisyon incelemesine iletebilirsiniz.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/student/internships/${internshipId}`)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-700 text-white text-sm font-semibold hover:bg-purple-800 transition shadow-sm shrink-0"
          >
            Defteri Gönder
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )

    case 'WAIT_FOR_EMPLOYER':
      return (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-2xl bg-amber-50 border border-amber-200 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-amber-100 text-amber-800 shrink-0 mt-0.5">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-base font-bold text-amber-950">İşveren Değerlendirmesi Bekleniyor</h4>
              <p className="text-xs text-amber-800 mt-1">
                İşvereninizin e-posta adresine güvenli değerlendirme bağlantısı gönderilmiştir. Değerlendirme tamamlandığında komisyon nihai notu verecektir.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/student/internships/${internshipId}`)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-amber-300 bg-white text-amber-900 text-sm font-semibold hover:bg-amber-50 transition shadow-sm shrink-0"
          >
            Durumu Görüntüle
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )

    case 'WAIT_FOR_GRADING':
      return (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-2xl bg-sky-50 border border-sky-200 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-sky-100 text-sky-800 shrink-0 mt-0.5">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-base font-bold text-sky-950">İşveren Değerlendirmesi Tamamlandı</h4>
              <p className="text-xs text-sky-800 mt-1">
                İşveren stajyer değerlendirme anketini doldurdu. Akademik komisyonun nihai onay ve notlandırması bekleniyor.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/student/internships/${internshipId}`)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-sky-300 bg-white text-sky-900 text-sm font-semibold hover:bg-sky-50 transition shadow-sm shrink-0"
          >
            Detayları Gör
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )

    case 'REVISION_REQUIRED':
      return (
        <div className="flex flex-col gap-3 p-5 rounded-2xl bg-rose-50 border border-rose-200 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-rose-100 text-rose-800 shrink-0 mt-0.5">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-base font-bold text-rose-950">Komisyon Tarafından Düzeltme / Revizyon İstendi</h4>
                <p className="text-xs text-rose-800 mt-1">
                  Staj başvurunuzda veya defterinizde komisyon tarafından eksiklikler tespit edilmiştir. Lütfen notu inceleyip düzeltmeleri tamamlayınız.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/student/internships/${internshipId}`)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-700 text-white text-sm font-semibold hover:bg-rose-800 transition shadow-sm shrink-0"
            >
              Düzeltmeleri Yap
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          {revisionNote && (
            <div className="mt-2 p-3 rounded-xl bg-white border border-rose-200 text-xs text-rose-900 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Komisyon Notu:</span> {revisionNote}
              </div>
            </div>
          )}
        </div>
      )

    case 'DONE':
      return (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-2xl bg-emerald-50 border border-emerald-200 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-800 shrink-0 mt-0.5">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-base font-bold text-emerald-950">Stajınız Başarıyla Tamamlandı!</h4>
              <p className="text-xs text-emerald-800 mt-1">
                Tüm aşamalar ve değerlendirmeler başarıyla sonuçlandı. Resmî Staj Defteri ve Sicil Fişi belgelerinizi indirebilirsiniz.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/student/internships/${internshipId}`)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition shadow-sm shrink-0"
          >
            Belgeleri ve Sonucu Gör
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )

    default:
      return null
  }
}
