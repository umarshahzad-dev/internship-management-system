import {
  ArrowRight,
  FileCheck2,
  FileSignature,
  FileWarning,
  Users2,
} from 'lucide-react'
import type { AcademicDashboardStats } from '../api/dashboard'

interface AcademicDashboardQueueCardsProps {
  stats?: AcademicDashboardStats
  onNavigate: (route: string) => void
}

export function AcademicDashboardQueueCards({ stats, onNavigate }: AcademicDashboardQueueCardsProps) {
  const cards = [
    {
      id: 'pending-applications',
      title: 'Onay Bekleyen Başvurular',
      description: 'Komisyon incelemesi ve onayı bekleyen öğrenci başvuruları',
      count: stats?.pendingApplications ?? 0,
      icon: FileCheck2,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
      border: 'border-amber-200',
      hoverBorder: 'hover:border-amber-400',
      badgeBg: 'bg-amber-100 text-amber-800',
      route: '/academic/applications',
    },
    {
      id: 'pending-evaluations',
      title: 'Defter Değerlendirme',
      description: 'İşveren değerlendirmesi tamamlanmış veya elden teslim staj defterleri',
      count: stats?.pendingEvaluations ?? 0,
      icon: FileSignature,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      border: 'border-blue-200',
      hoverBorder: 'hover:border-blue-400',
      badgeBg: 'bg-blue-100 text-blue-800',
      route: '/academic/evaluations',
    },
    {
      id: 'revision-requested',
      title: 'Düzeltme İstenenler',
      description: 'Öğrenciden evrak veya defter düzeltmesi talep edilmiş stajlar',
      count: stats?.revisionRequested ?? 0,
      icon: FileWarning,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
      border: 'border-purple-200',
      hoverBorder: 'hover:border-purple-400',
      badgeBg: 'bg-purple-100 text-purple-800',
      route: '/academic/applications?status=REVISION_REQUESTED',
    },
    {
      id: 'active-internships',
      title: 'Aktif Stajlar',
      description: 'Halihazırda işletmelerde stajı devam eden bölüm öğrencileri',
      count: stats?.activeInternships ?? 0,
      icon: Users2,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
      border: 'border-emerald-200',
      hoverBorder: 'hover:border-emerald-400',
      badgeBg: 'bg-emerald-100 text-emerald-800',
      route: '/academic/students?status=ONGOING',
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon
        return (
          <button
            key={card.id}
            type="button"
            onClick={() => onNavigate(card.route)}
            className={`group relative flex flex-col justify-between rounded-xl border bg-white p-5 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${card.border} ${card.hoverBorder}`}
          >
            <div>
              <div className="flex items-center justify-between">
                <div className={`grid h-12 w-12 place-items-center rounded-lg ${card.bg}`}>
                  <Icon className={`h-6 w-6 ${card.color}`} />
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${card.badgeBg}`}>
                  İşlem
                </span>
              </div>
              <p className="mt-4 text-3xl font-extrabold tracking-tight text-navy">
                {card.count}
              </p>
              <h3 className="mt-1 text-sm font-semibold text-gray-900 group-hover:text-navy">
                {card.title}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs text-gray-500">
                {card.description}
              </p>
            </div>

            <div className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-navy transition group-hover:translate-x-1">
              <span>Kuyruğu Görüntüle</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </button>
        )
      })}
    </div>
  )
}
