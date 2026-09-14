import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import {
  FileCheck2,
  FileSignature,
  FileWarning,
  Users2,
  RotateCw,
  ArrowRight,
  Sparkles,
  BookOpen,
  Building2,
  Megaphone,
} from 'lucide-react'
import { api } from '../../../lib/api'
import { DocumentTitle } from '../../../routes/pages'
import { PageHeader, Panel, Button, Spinner, ErrorState } from '../../../components/ui'

interface AcademicDashboardStats {
  pendingApplications: number
  pendingEvaluations: number
  revisionRequested: number
  activeInternships: number
}

export function AcademicDashboardPage() {
  const navigate = useNavigate()

  const {
    data: stats,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery<AcademicDashboardStats>({
    queryKey: ['academic', 'dashboard'],
    queryFn: async () => {
      const response = await api.get<AcademicDashboardStats>('/academic/dashboard')
      return response.data
    },
    staleTime: 60_000,
  })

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
    <>
      <DocumentTitle title="Akademik çalışma alanı" />
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <PageHeader
            title="Staj Komisyonu Çalışma Alanı"
            description="Bölümünüz staj süreçlerini, onay kuyruklarını ve defter değerlendirmelerini yönetin."
          />
          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              onClick={() => void refetch()}
              disabled={isFetching}
              className="flex items-center gap-2"
            >
              <RotateCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
              <span>Yenile</span>
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <Spinner size="lg" />
          </div>
        ) : isError ? (
          <ErrorState
            title="Veriler yüklenemedi"
            message="Komisyon gösterge paneli verileri alınırken bir hata oluştu."
            onRetry={() => void refetch()}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {cards.map((card) => {
                const Icon = card.icon
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => navigate(card.route)}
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

            {/* Quick Access & Guidelines */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <Panel className="lg:col-span-2">
                <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-navy" />
                    <h2 className="text-base font-bold text-navy">Komisyon Hızlı İşlemleri</h2>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => navigate('/academic/applications')}
                    className="flex items-start gap-3 rounded-lg border border-gray-200 p-3 text-left transition hover:border-navy hover:bg-gray-50/50"
                  >
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded bg-amber-50 text-amber-600">
                      <FileCheck2 className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-navy">Başvuruları İncele</p>
                      <p className="text-xs text-gray-500">
                        Öğrenci formlarını, SGK ve onay evraklarını doğrula
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('/academic/evaluations')}
                    className="flex items-start gap-3 rounded-lg border border-gray-200 p-3 text-left transition hover:border-navy hover:bg-gray-50/50"
                  >
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded bg-blue-50 text-blue-600">
                      <FileSignature className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-navy">Staj Defteri Değerlendir</p>
                      <p className="text-xs text-gray-500">
                        Günlük raporları ve işveren sicil fişini puanla
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('/academic/document-types')}
                    className="flex items-start gap-3 rounded-lg border border-gray-200 p-3 text-left transition hover:border-navy hover:bg-gray-50/50"
                  >
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded bg-emerald-50 text-emerald-600">
                      <BookOpen className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-navy">Bölüm Belge Türleri</p>
                      <p className="text-xs text-gray-500">
                        Zorunlu ve isteğe bağlı staj başvuru belgelerini yapılandır
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('/academic/resources')}
                    className="flex items-start gap-3 rounded-lg border border-gray-200 p-3 text-left transition hover:border-navy hover:bg-gray-50/50"
                  >
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded bg-purple-50 text-purple-600">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-navy">Yardımcı Dokümanlar</p>
                      <p className="text-xs text-gray-500">
                        Öğrencilerin indirebileceği yönerge ve şablon dosyaları
                      </p>
                    </div>
                  </button>
                </div>
              </Panel>

              <Panel>
                <div className="flex items-center gap-2 border-b border-gray-100 pb-4">
                  <Megaphone className="h-5 w-5 text-navy" />
                  <h2 className="text-base font-bold text-navy">Bölüm Duyuruları</h2>
                </div>
                <div className="mt-4 space-y-3">
                  <p className="text-xs text-gray-600 leading-relaxed">
                    Staj komisyonu duyurularını yönetebilir, staj tarihleri ve teslim kuralları
                    hakkında öğrencilere anlık bildirim gönderebilirsiniz.
                  </p>
                  <Button
                    variant="outline"
                    className="w-full justify-center"
                    onClick={() => navigate('/academic/announcements')}
                  >
                    Duyuruları Yönet
                  </Button>
                </div>
              </Panel>
            </div>
          </>
        )}
      </div>
    </>
  )
}
