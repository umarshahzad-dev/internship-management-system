import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { Eye } from 'lucide-react'
import {
  Badge,
  DataToolbar,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  Panel,
  Pagination,
  Select,
  Table,
} from '../../../components/ui'
import { DocumentTitle } from '../../../routes/pages'
import { fetchAdminInternships } from '../api/internships'
import { adminInternshipStatusLabels } from '../model/internship-status-labels'

export function AdminInternshipsPage() {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? ''
  const term = params.get('term') ?? ''
  const page = Number(params.get('page') ?? 1)

  const query = useQuery({
    queryKey: ['admin', 'internships', { status, term, page }],
    queryFn: () => fetchAdminInternships(status, term, page),
  })

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([key, value]) => {
      if (value) next.set(key, value)
      else next.delete(key)
    })
    setParams(next)
  }

  const rows = query.data?.items ?? []

  return (
    <>
      <DocumentTitle title="Yönetici staj görünümü" />
      <PageHeader
        title="Staj kayıtları"
        description="Yönetici görünümü — salt okunur erişim."
        backHref="/dashboard"
        backLabel="Panele dön"
      />
      <Panel>
        <DataToolbar
          search={{
            value: '',
            onChange: () => undefined,
            placeholder: 'Kayıtlar filtreleri URL üzerinden yönetilir',
          }}
          filters={
            <div className="flex items-end gap-2">
              <Select
                label="Durum"
                value={status}
                onChange={(event) => update({ status: event.target.value || null, page: '1' })}
                options={[
                  { value: '', label: 'Tüm durumlar' },
                  ...Object.entries(adminInternshipStatusLabels).map(([value, label]) => ({ value, label })),
                ]}
              />
              <button
                type="button"
                className="min-h-10 rounded border border-gray-300 bg-white px-3 text-sm font-semibold text-navy"
                onClick={() => update({ term: term ? null : 'current', page: '1' })}
              >
                {term ? 'Tüm Dönemler' : 'Aktif Dönem'}
              </button>
            </div>
          }
        />
        {term ? (
          <div className="mb-3 inline-flex rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">
            Dönem: Aktif dönem
          </div>
        ) : null}
        {query.isFetching && !query.isLoading ? (
          <p className="mb-2 text-xs text-gray-500">Güncelleniyor…</p>
        ) : null}
        {query.isLoading ? (
          <LoadingState label="Staj kayıtları yükleniyor" />
        ) : query.isError ? (
          <ErrorState
            title="Staj kayıtları alınamadı"
            message="Salt okunur kayıtlar yüklenirken bir sorun oluştu."
            onRetry={() => void query.refetch()}
          />
        ) : rows.length === 0 ? (
          <EmptyState title="Kayıt bulunamadı" message="Seçilen filtrelerde görüntülenecek staj yok." />
        ) : (
          <>
            <Table
              caption="Yönetici staj kayıtları"
              columns={[
                {
                  key: 'studentName',
                  header: 'Öğrenci',
                  render: (row) => (
                    <span>
                      {row.studentName}
                      <small className="ml-1 text-gray-500">{row.studentNumber ?? '—'}</small>
                    </span>
                  ),
                },
                { key: 'departmentName', header: 'Bölüm' },
                { key: 'companyName', header: 'Firma' },
                { key: 'startDate', header: 'Tarih', render: (row) => `${row.startDate} — ${row.endDate}` },
                {
                  key: 'status',
                  header: 'Durum',
                  render: (row) => (
                    <Badge variant="info">
                      {adminInternshipStatusLabels[row.status] ?? row.status}
                    </Badge>
                  ),
                },
                {
                  key: 'actions',
                  header: 'Görünüm',
                  render: (row) => (
                    <Link
                      className="inline-flex items-center gap-1 font-semibold text-navy underline"
                      to={`/admin/internships/${row.id}`}
                    >
                      <Eye className="h-4 w-4" aria-hidden="true" />
                      Detay
                    </Link>
                  ),
                },
              ]}
              data={rows}
              rowKey={(row) => row.id}
            />
            <Pagination
              className="mt-4 justify-end"
              page={page}
              totalPages={Math.max(1, Math.ceil((query.data?.total ?? 0) / 20))}
              onPageChange={(next) => update({ page: String(next) })}
            />
          </>
        )}
      </Panel>
    </>
  )
}
