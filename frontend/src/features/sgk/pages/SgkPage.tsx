import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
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
import { DocumentTitle } from '../../../routes/pages'
import { useTableUrlState } from '../../shared/hooks/useTableUrlState'
import { fetchSgkDocument, fetchSgkRows, updateSgkStatus, uploadSgkDocument } from '../api/sgk'
import { getSgkStatusOptions, resolveSgkRowStatus } from '../model/status'

export function SgkPage() {
  const query = useQuery({ queryKey: queryKeys.sgk.all, queryFn: fetchSgkRows })
  const [rowStatuses, setRowStatuses] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function updateStatus(id: string, nextStatus: string) {
    try {
      await updateSgkStatus(id, nextStatus)
      setRowStatuses((current) => ({ ...current, [id]: nextStatus }))
      setMessage('SGK durumu güncellendi.')
      setError('')
      await query.refetch()
    } catch (cause) {
      setError((cause as { message?: string }).message ?? 'SGK durumu güncellenemedi.')
    }
  }

  async function uploadDocument(id: string, file: File) {
    try {
      const data = new FormData()
      data.append('file', file)
      await uploadSgkDocument(id, data)
      setMessage('SGK belgesi yüklendi.')
      setError('')
      await query.refetch()
    } catch (cause) {
      setError((cause as { message?: string }).message ?? 'SGK belgesi yüklenemedi.')
    }
  }

  async function downloadDocument(id: string) {
    try {
      const blob = await fetchSgkDocument(id)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'sgk-ise-giris-bildirgesi.pdf'
      link.click()
      URL.revokeObjectURL(url)
    } catch (cause) {
      setError((cause as { message?: string }).message ?? 'SGK belgesi indirilemedi.')
    }
  }

  const table = useTableUrlState()
  const rows = (query.data ?? []).filter((row) =>
    Object.values(row).some((value) =>
      String(value ?? '').toLowerCase().includes(table.search.toLowerCase()),
    ),
  )
  const totalPages = Math.max(1, Math.ceil(rows.length / table.pageSize))
  const pageRows = rows.slice((table.page - 1) * table.pageSize, table.page * table.pageSize)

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
        <Badge variant="info">{resolveSgkRowStatus(row, rowStatuses)}</Badge>
      ),
    },
    {
      key: 'actions',
      header: 'İşlem',
      render: (row: (typeof pageRows)[number]) => {
        const id = String(row.id)
        const currentStatus = resolveSgkRowStatus(row, rowStatuses)

        return (
          <div className="flex items-center gap-2">
            <Select
              label={`Durum · ${id}`}
              value={currentStatus}
              disabled={currentStatus === 'ACTIVE'}
              onChange={(event) => void updateStatus(id, event.target.value)}
              options={getSgkStatusOptions(currentStatus)}
            />
            <FileUpload
              label="Belge"
              onFilesSelected={(files) => {
                const file = files[0]
                if (file) void uploadDocument(id, file)
              }}
            />
            {row.documentPath ? (
              <button
                type="button"
                className="text-sm font-semibold text-navy underline"
                onClick={() => void downloadDocument(id)}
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
          ) : rows.length === 0 ? (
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
        {message ? (
          <p className="mt-3 text-sm text-navy" role="status">
            {message}
          </p>
        ) : null}
        {error ? (
          <p className="mt-3 text-sm text-red" role="alert">
            {error}
          </p>
        ) : null}
      </Panel>
    </>
  )
}
