import { useNavigate } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FileUp,
  Send,
  ShieldCheck,
} from 'lucide-react'
import type { NextActionType } from '../types'

interface DynamicActionBannerProps {
  internshipId: string
  nextAction: NextActionType
  revisionNote?: string | null
}

interface ActionBannerContent {
  icon: LucideIcon
  title: string
  description: string
  buttonLabel: string
  buttonClassName: string
  containerClassName: string
  rowClassName: string
  iconContainerClassName: string
  titleClassName: string
  descriptionClassName: string
  destination: 'application' | 'internship'
  revisionStyle?: boolean
}

const BANNER_ROW_CLASS =
  'flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-2xl shadow-sm'
const BANNER_CONTENT_ROW_CLASS = 'flex items-start gap-3'
const BANNER_BUTTON_BASE_CLASS =
  'inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition shadow-sm shrink-0'

const ACTION_BANNERS: Record<NextActionType, ActionBannerContent> = {
  UPLOAD_DOCUMENTS: {
    icon: FileUp,
    title: 'Gerekli Evrakları Tamamlayınız',
    description:
      'Staj başvurunuz taslak halindedir. Başvurunuzu staj komisyonuna iletmek için gerekli belgeleri yükleyip teslim ediniz.',
    buttonLabel: 'Evrakları Yükle / Düzenle',
    buttonClassName: `${BANNER_BUTTON_BASE_CLASS} bg-amber-700 text-white hover:bg-amber-800`,
    containerClassName: `${BANNER_ROW_CLASS} bg-amber-50 border border-amber-200`,
    rowClassName: BANNER_CONTENT_ROW_CLASS,
    iconContainerClassName: 'p-2.5 rounded-xl bg-amber-100 text-amber-800 shrink-0 mt-0.5',
    titleClassName: 'text-base font-bold text-amber-950',
    descriptionClassName: 'text-xs text-amber-800 mt-1',
    destination: 'application',
  },
  WAIT_FOR_COMMISSION: {
    icon: Clock,
    title: 'Komisyon İncelemesi Devam Ediyor',
    description:
      'Staj başvurunuz akademik staj komisyonuna başarıyla teslim edilmiştir. İnceleme tamamlandığında durumunuz güncellenecektir.',
    buttonLabel: 'Başvuru Detayını Gör',
    buttonClassName: `${BANNER_BUTTON_BASE_CLASS} border border-blue-300 bg-white text-blue-900 hover:bg-blue-50`,
    containerClassName: `${BANNER_ROW_CLASS} bg-blue-50 border border-blue-200`,
    rowClassName: BANNER_CONTENT_ROW_CLASS,
    iconContainerClassName: 'p-2.5 rounded-xl bg-blue-100 text-blue-800 shrink-0 mt-0.5',
    titleClassName: 'text-base font-bold text-blue-950',
    descriptionClassName: 'text-xs text-blue-800 mt-1',
    destination: 'internship',
  },
  WAIT_FOR_SGK: {
    icon: ShieldCheck,
    title: 'SGK İşe Giriş Bildirgesi Hazırlanıyor',
    description:
      'Başvurunuz komisyon tarafından onaylandı. İdari personel SGK işlemlerinizi yürütmektedir.',
    buttonLabel: 'Staj Durumunu İncele',
    buttonClassName: `${BANNER_BUTTON_BASE_CLASS} border border-indigo-300 bg-white text-indigo-900 hover:bg-indigo-50`,
    containerClassName: `${BANNER_ROW_CLASS} bg-indigo-50 border border-indigo-200`,
    rowClassName: BANNER_CONTENT_ROW_CLASS,
    iconContainerClassName: 'p-2.5 rounded-xl bg-indigo-100 text-indigo-800 shrink-0 mt-0.5',
    titleClassName: 'text-base font-bold text-indigo-950',
    descriptionClassName: 'text-xs text-indigo-800 mt-1',
    destination: 'internship',
  },
  START_LOGGING: {
    icon: BookOpen,
    title: 'Stajınız Aktif — Günlüklerinizi Giriniz',
    description:
      'Staj süreciniz devam etmektedir. Her iş günü için yaptığınız çalışmaları ve departman bilgilerini günlüğe kaydediniz.',
    buttonLabel: 'Günlükleri Doldur',
    buttonClassName: `${BANNER_BUTTON_BASE_CLASS} bg-emerald-700 text-white hover:bg-emerald-800`,
    containerClassName: `${BANNER_ROW_CLASS} bg-emerald-50 border border-emerald-200`,
    rowClassName: BANNER_CONTENT_ROW_CLASS,
    iconContainerClassName: 'p-2.5 rounded-xl bg-emerald-100 text-emerald-800 shrink-0 mt-0.5',
    titleClassName: 'text-base font-bold text-emerald-950',
    descriptionClassName: 'text-xs text-emerald-800 mt-1',
    destination: 'internship',
  },
  LOGBOOK_READY: {
    icon: Send,
    title: 'Tüm Günler Dolduruldu — Defteri Gönderiniz',
    description:
      'Tüm zorunlu iş günleri dolduruldu. Defterinizi onaylayıp işveren değerlendirmesine ve komisyon incelemesine iletebilirsiniz.',
    buttonLabel: 'Defteri Gönder',
    buttonClassName: `${BANNER_BUTTON_BASE_CLASS} bg-purple-700 text-white hover:bg-purple-800`,
    containerClassName: `${BANNER_ROW_CLASS} bg-purple-50 border border-purple-200`,
    rowClassName: BANNER_CONTENT_ROW_CLASS,
    iconContainerClassName: 'p-2.5 rounded-xl bg-purple-100 text-purple-800 shrink-0 mt-0.5',
    titleClassName: 'text-base font-bold text-purple-950',
    descriptionClassName: 'text-xs text-purple-800 mt-1',
    destination: 'internship',
  },
  WAIT_FOR_EMPLOYER: {
    icon: Clock,
    title: 'İşveren Değerlendirmesi Bekleniyor',
    description:
      'İşvereninizin e-posta adresine güvenli değerlendirme bağlantısı gönderilmiştir. Değerlendirme tamamlandığında komisyon nihai notu verecektir.',
    buttonLabel: 'Durumu Görüntüle',
    buttonClassName: `${BANNER_BUTTON_BASE_CLASS} border border-amber-300 bg-white text-amber-900 hover:bg-amber-50`,
    containerClassName: `${BANNER_ROW_CLASS} bg-amber-50 border border-amber-200`,
    rowClassName: BANNER_CONTENT_ROW_CLASS,
    iconContainerClassName: 'p-2.5 rounded-xl bg-amber-100 text-amber-800 shrink-0 mt-0.5',
    titleClassName: 'text-base font-bold text-amber-950',
    descriptionClassName: 'text-xs text-amber-800 mt-1',
    destination: 'internship',
  },
  WAIT_FOR_GRADING: {
    icon: CheckCircle2,
    title: 'İşveren Değerlendirmesi Tamamlandı',
    description:
      'İşveren stajyer değerlendirme anketini doldurdu. Akademik komisyonun nihai onay ve notlandırması bekleniyor.',
    buttonLabel: 'Detayları Gör',
    buttonClassName: `${BANNER_BUTTON_BASE_CLASS} border border-sky-300 bg-white text-sky-900 hover:bg-sky-50`,
    containerClassName: `${BANNER_ROW_CLASS} bg-sky-50 border border-sky-200`,
    rowClassName: BANNER_CONTENT_ROW_CLASS,
    iconContainerClassName: 'p-2.5 rounded-xl bg-sky-100 text-sky-800 shrink-0 mt-0.5',
    titleClassName: 'text-base font-bold text-sky-950',
    descriptionClassName: 'text-xs text-sky-800 mt-1',
    destination: 'internship',
  },
  REVISION_REQUIRED: {
    icon: AlertTriangle,
    title: 'Komisyon Tarafından Düzeltme / Revizyon İstendi',
    description:
      'Staj başvurunuzda veya defterinizde komisyon tarafından eksiklikler tespit edilmiştir. Lütfen notu inceleyip düzeltmeleri tamamlayınız.',
    buttonLabel: 'Düzeltmeleri Yap',
    buttonClassName: `${BANNER_BUTTON_BASE_CLASS} bg-rose-700 text-white hover:bg-rose-800`,
    containerClassName: 'flex flex-col gap-3 p-5 rounded-2xl bg-rose-50 border border-rose-200 shadow-sm',
    rowClassName: 'flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4',
    iconContainerClassName: 'p-2.5 rounded-xl bg-rose-100 text-rose-800 shrink-0 mt-0.5',
    titleClassName: 'text-base font-bold text-rose-950',
    descriptionClassName: 'text-xs text-rose-800 mt-1',
    destination: 'internship',
    revisionStyle: true,
  },
  DONE: {
    icon: CheckCircle2,
    title: 'Stajınız Başarıyla Tamamlandı!',
    description:
      'Tüm aşamalar ve değerlendirmeler başarıyla sonuçlandı. Resmî Staj Defteri ve Sicil Fişi belgelerinizi indirebilirsiniz.',
    buttonLabel: 'Belgeleri ve Sonucu Gör',
    buttonClassName: `${BANNER_BUTTON_BASE_CLASS} bg-emerald-700 text-white hover:bg-emerald-800`,
    containerClassName: `${BANNER_ROW_CLASS} bg-emerald-50 border border-emerald-200`,
    rowClassName: BANNER_CONTENT_ROW_CLASS,
    iconContainerClassName: 'p-2.5 rounded-xl bg-emerald-100 text-emerald-800 shrink-0 mt-0.5',
    titleClassName: 'text-base font-bold text-emerald-950',
    descriptionClassName: 'text-xs text-emerald-800 mt-1',
    destination: 'internship',
  },
}

export function DynamicActionBanner({
  internshipId,
  nextAction,
  revisionNote,
}: DynamicActionBannerProps) {
  const navigate = useNavigate()
  const content = ACTION_BANNERS[nextAction]

  if (!content) return null

  const Icon = content.icon
  const destination =
    content.destination === 'application'
      ? `/student/apply?id=${internshipId}`
      : `/student/internships/${internshipId}`
  const message = (
    <div className="flex items-start gap-3">
      <div className={content.iconContainerClassName}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <h4 className={content.titleClassName}>{content.title}</h4>
        <p className={content.descriptionClassName}>{content.description}</p>
      </div>
    </div>
  )
  const button = (
    <button
      type="button"
      onClick={() => navigate(destination)}
      className={content.buttonClassName}
    >
      {content.buttonLabel}
      <ArrowRight className="h-4 w-4" />
    </button>
  )

  return (
    <div className={content.containerClassName}>
      {content.revisionStyle ? (
        <div className={content.rowClassName}>
          {message}
          {button}
        </div>
      ) : (
        <>
          {message}
          {button}
        </>
      )}
      {content.revisionStyle && revisionNote && (
        <div className="mt-2 p-3 rounded-xl bg-white border border-rose-200 text-xs text-rose-900 flex items-start gap-2">
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Komisyon Notu:</span> {revisionNote}
          </div>
        </div>
      )}
    </div>
  )
}
