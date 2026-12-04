import { useQuery } from '@tanstack/react-query'
import {
  Badge,
  DataToolbar,
  EmptyState,
  ErrorState,
  FileUpload,
  LoadingState,
  PageHeader,
  Panel,
  Pagination,
  Select,
  Table,
} from '../../../components/ui'
import { queryKeys } from '../../../lib/query-keys'
import { DocumentTitle } from '../../../components/ui'
import { useTableUrlState } from '../../shared'
import { fetchSgkPage } from '../api/sgk'
import { getSgkStatusOptions, resolveSgkRowStatus } from '../model/status'
import { useSgkActions } from '../hooks/useSgkActions'

export function SgkPage() {
  const table = useTableUrlState()
  const query = useQuery({
    queryKey: [
      ...queryKeys.sgk.all,
      {
        page: table.page,
        pageSize: table.pageSize,
        search: table.search.trim() || undefined,
      },
    ],
    queryFn: () =>
      fetchSgkPage({
        page: table.page,
        pageSize: table.pageSize,
        search: table.search.trim() || undefined,
      }),
  })
  const actions = useSgkActions(query.refetch)

  const pageRows = query.data?.items ?? []
  const totalPages = Math.max(1, Math.ceil((query.data?.total ?? 0) / table.pageSize))

  const columns = [
    {
      key: 'studentName',
      header: 'Öğrenci',
      render: (row: (typeof pageRows)[number]) => (
        <span>
          {String(row.studentName ?? '—')}
          <small className="ml-1 text-gray-500">{String(row.studentNumber ?? '')}</small>
        </span>
      ),
    },
    {
      key: 'companyName',
      header: 'Firma',
    },
    {
      key: 'startDate',
      header: 'Staj tarihleri',
      render: (row: (typeof pageRows)[number]) => (
        <span>
          {String(row.startDate ?? '—')} — {String(row.endDate ?? '—')}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Durum',
      render: (row: (typeof pageRows)[number]) => (
        <Badge variant="info">{resolveSgkRowStatus(row, actions.rowStatuses)}</Badge>
      ),
    },
    {
      key: 'actions',
      header: 'İşlem',
      render: (row: (typeof pageRows)[number]) => {
        const id = String(row.id)
        const currentStatus = resolveSgkRowStatus(row, actions.rowStatuses)

        return (
          <div className="flex items-center gap-2">
            <Select
              label={`Durum · ${id}`}
              value={currentStatus}
              disabled={currentStatus === 'ACTIVE'}
              onChange={(event) => void actions.updateStatus(id, event.target.value)}
              options={getSgkStatusOptions(currentStatus)}
            />
            <FileUpload
              label="Belge"
              onFilesSelected={(files) => {
                const file = files[0]
                if (file) void actions.uploadDocument(id, file)
              }}
            />
            {row.documentPath ? (
              <button
                type="button"
                className="text-sm font-semibold text-navy underline"
                onClick={() => void actions.downloadDocument(id)}
              >
                Belgeyi indir
              </button>
            ) : null}
          </div>
        )
      },
    },
  ]

  return (
    <>
      <DocumentTitle title="SGK işlemleri" />
      <PageHeader
        title="SGK işlemleri"
        description="Staj sigorta kayıtlarını ve belge durumlarını bölüm kapsamınızda yönetin."
        backHref="/dashboard"
        backLabel="Panele dön"
      />
      <Panel>
        <DataToolbar
          search={{
            value: table.search,
            onChange: (value) => table.update({ search: value }),
            placeholder: 'Öğrenci, firma veya durum ara',
          }}
        />
        <div className="mt-4">
          {query.isLoading ? (
            <LoadingState label="SGK kayıtları yükleniyor" />
          ) : query.isError ? (
            <ErrorState
              title="SGK kayıtları alınamadı"
              message="Kayıtlar yüklenirken bir sorun oluştu."
              onRetry={() => void query.refetch()}
            />
          ) : pageRows.length === 0 ? (
            <EmptyState
              title={table.search ? 'Sonuç bulunamadı' : 'SGK kaydı bulunamadı'}
              message={
                table.search
                  ? 'Arama ölçütünü değiştirip tekrar deneyin.'
                  : 'Onaylanan stajlar SGK kuyruğuna otomatik eklenir.'
              }
            />
          ) : (
            <>
              <Table
                caption="SGK kayıtları"
                columns={columns}
                data={pageRows}
                rowKey={(row) => String(row.id)}
              />
              <Pagination
                className="mt-4 justify-end"
                page={Math.min(table.page, totalPages)}
                totalPages={totalPages}
                onPageChange={(page) => table.update({ page })}
              />
            </>
          )}
        </div>
        {actions.message ? (
          <p className="mt-3 text-sm text-navy" role="status">
            {actions.message}
          </p>
        ) : null}
        {actions.error ? (
          <p className="mt-3 text-sm text-red" role="alert">
            {actions.error}
          </p>
        ) : null}
      </Panel>
    </>
  )
}
