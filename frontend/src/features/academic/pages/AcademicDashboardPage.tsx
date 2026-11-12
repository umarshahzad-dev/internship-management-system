import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import {
  FileCheck2,
  FileSignature,
  RotateCw,
  Sparkles,
  BookOpen,
  Building2,
  Megaphone,
} from 'lucide-react'
import { DocumentTitle } from '../../../routes/pages'
import { PageHeader, Panel, Button, Spinner, ErrorState } from '../../../components/ui'
import { fetchAcademicDashboardStats } from '../api/dashboard'
import type { AcademicDashboardStats } from '../api/dashboard'
import { AcademicDashboardQueueCards } from '../components/AcademicDashboardQueueCards'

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
    queryFn: fetchAcademicDashboardStats,
    staleTime: 60_000,
  })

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
            <AcademicDashboardQueueCards stats={stats} onNavigate={navigate} />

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
