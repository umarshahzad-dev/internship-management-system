import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import {
  RotateCw,
} from 'lucide-react'
import { DocumentTitle } from '../../../components/ui'
import { PageHeader, Button, Spinner, ErrorState } from '../../../components/ui'
import { fetchAcademicDashboardStats } from '../api/dashboard'
import type { AcademicDashboardStats } from '../api/dashboard'
import { AcademicDashboardQueueCards } from '../components/AcademicDashboardQueueCards'
import { AcademicDashboardQuickActions } from '../components/AcademicDashboardQuickActions'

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

            <AcademicDashboardQuickActions onNavigate={navigate} />
          </>
        )}
      </div>
    </>
  )
}
