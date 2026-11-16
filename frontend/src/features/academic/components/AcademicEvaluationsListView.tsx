import {
  PageHeader,
  Panel,
  DataToolbar,
  Pagination,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../../components/ui'
import type { EvaluationListItem } from '../api'
import { AcademicEvaluationQueueTable } from './AcademicEvaluationQueueTable'

type AcademicEvaluationsListData = {
  items: EvaluationListItem[]
  total: number
}

type AcademicEvaluationsListViewProps = {
  data?: AcademicEvaluationsListData
  isLoading: boolean
  isError: boolean
  search: string
  page: number
  totalPages: number
  onSearchChange: (value: string) => void
  onRetry: () => void
  onPageChange: (page: number) => void
  onSelect: (internshipId: string) => void
}

export function AcademicEvaluationsListView({
  data,
  isLoading,
  isError,
  search,
  page,
  totalPages,
  onSearchChange,
  onRetry,
  onPageChange,
  onSelect,
}: AcademicEvaluationsListViewProps) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Staj Defteri Değerlendirmeleri"
        description="Tamamlanan stajların günlük defter raporlarını, işveren sicil fişi notlarını inceleyin ve kesin not verin."
        backHref="/academic/dashboard"
        backLabel="Çalışma alanına dön"
      />

      <Panel>
        <div className="mt-2">
          <DataToolbar
            search={{
              value: search,
              onChange: onSearchChange,
              placeholder: 'Öğrenci adı, no veya firma ara…',
            }}
          />
        </div>

        {isLoading ? (
          <LoadingState label="Değerlendirme kuyruğu yükleniyor…" />
        ) : isError ? (
          <ErrorState
            title="Değerlendirmeler alınamadı"
            message="Veri yüklenirken bir hata meydana geldi."
            onRetry={onRetry}
          />
        ) : data?.items.length === 0 ? (
          <EmptyState
            title="Değerlendirme bekleyen staj yok"
            message="Şu anda komisyon incelemesi bekleyen staj defteri bulunmamaktadır."
          />
        ) : (
          <div className="mt-4 space-y-4">
            <AcademicEvaluationQueueTable
              evaluations={data?.items ?? []}
              onSelect={onSelect}
            />
            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={onPageChange}
            />
          </div>
        )}
      </Panel>
    </div>
  )
}
