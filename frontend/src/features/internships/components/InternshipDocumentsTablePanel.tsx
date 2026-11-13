import {
  Button,
  DataToolbar,
  EmptyState,
  ErrorState,
  LoadingState,
  Pagination,
  Panel,
  Select,
  Table,
} from '../../../components/ui'
import { canReviewDocuments } from '../../../routes/capabilities'
import type { UserRole } from '../../auth/auth.types'
import type { ApplicationDocument } from '../model/documents'

interface QueryState {
  isFetching: boolean
  isLoading: boolean
  isError: boolean
  refetch: () => unknown
}

interface TableState {
  search: string
  sort: string
  onSearchChange: (value: string) => void
  onSortChange: (value: string) => void
}

interface PaginationState {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

interface ReviewState {
  message: string | null
  error: string | null
  isPending: boolean
  variables?: { documentId: string; decision: 'accept' | 'reject' }
  onAccept: (documentId: string) => void
  onReject: (documentId: string) => void
}

interface InternshipDocumentsTablePanelProps {
  role: UserRole
  query: QueryState
  filteredRows: ApplicationDocument[]
  pageRows: ApplicationDocument[]
  table: TableState
  pagination: PaginationState
  review: ReviewState
}

export function InternshipDocumentsTablePanel({
  role,
  query,
  filteredRows,
  pageRows,
  table,
  pagination,
  review,
}: InternshipDocumentsTablePanelProps) {
  return (
    <Panel title="Yüklenen belgeler">
      <DataToolbar
        search={{
          value: table.search,
          onChange: table.onSearchChange,
          placeholder: 'Belge ara',
        }}
        filters={
          <Select
            label="Sırala"
            value={table.sort}
            onChange={(event) => table.onSortChange(event.target.value)}
            options={[
              { value: 'originalFilename', label: 'Dosya' },
              { value: 'status', label: 'Durum' },
              { value: 'versionNumber', label: 'Versiyon' },
            ]}
            placeholder="Sıralama"
          />
        }
      />
      {query.isFetching && !query.isLoading ? (
        <p className="text-xs text-gray-500" role="status">
          Liste güncelleniyor…
        </p>
      ) : null}
      {review.message ? (
        <p className="mt-3 text-sm text-navy" role="status">
          {review.message}
        </p>
      ) : null}
      {review.error ? (
        <p className="mt-3 text-sm text-red" role="alert">
          {review.error}
        </p>
      ) : null}
      <div className="mt-4">
        {query.isLoading ? (
          <LoadingState label="Belgeler yükleniyor" />
        ) : query.isError ? (
          <ErrorState
            title="Belgeler alınamadı"
            message="Belgeler yüklenirken bir sorun oluştu."
            onRetry={() => void query.refetch()}
          />
        ) : filteredRows.length === 0 ? (
          <EmptyState
            title={table.search ? 'Sonuç bulunamadı' : 'Henüz belge yok'}
            message={
              table.search
                ? 'Arama ölçütünü değiştirip tekrar deneyin.'
                : 'İlk belgenizi yüklediğinizde burada görünecek.'
            }
          />
        ) : (
          <>
            <Table
              caption="Staj belgeleri"
              columns={[
                { key: 'originalFilename', header: 'Dosya' },
                {
                  key: 'documentTypeName',
                  header: 'Belge türü',
                  render: (row) =>
                    row.documentTypeName ??
                    row.documentType?.name ??
                    row.documentTypeId ??
                    '—',
                },
                { key: 'status', header: 'Durum' },
                { key: 'versionNumber', header: 'Versiyon' },
                ...(role === 'ACADEMIC'
                  ? [
                      {
                        key: 'review',
                        header: 'İnceleme',
                        render: (row: ApplicationDocument) => (
                          <div className="flex gap-2">
                            <Button
                              className="px-2"
                              disabled={!canReviewDocuments(role, row.status)}
                              loading={
                                review.isPending &&
                                review.variables?.documentId === row.id &&
                                review.variables.decision === 'accept'
                              }
                              onClick={() => review.onAccept(row.id)}
                            >
                              Kabul et
                            </Button>
                            <Button
                              variant="danger"
                              className="px-2"
                              disabled={!canReviewDocuments(role, row.status)}
                              loading={
                                review.isPending &&
                                review.variables?.documentId === row.id &&
                                review.variables.decision === 'reject'
                              }
                              onClick={() => review.onReject(row.id)}
                            >
                              Reddet
                            </Button>
                          </div>
                        ),
                      },
                    ]
                  : []),
              ]}
              data={pageRows}
              rowKey={(row) => row.id}
            />
            <Pagination
              className="mt-4 justify-end"
              page={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={pagination.onPageChange}
            />
          </>
        )}
      </div>
    </Panel>
  )
}
