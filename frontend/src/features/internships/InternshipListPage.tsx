import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import {
  Badge,
  Button,
  DataToolbar,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  PageHeader,
  Panel,
  Pagination,
  Select,
  Table,
} from '../../components/ui'
import { invalidateDomainQueries } from '../../lib/mutation-invalidation'
import { queryKeys } from '../../lib/query-keys'
import { DocumentTitle } from '../../routes/pages'
import type { UserRole } from '../auth/auth.types'
import { useAdminDepartment } from '../departments/department-context'
import { useTableUrlState } from '../shared/hooks/useTableUrlState'
import { createInternshipDraft } from './api/operations'
import { useCompanies, useInternships } from './internship.queries'
import type { InternshipListItem } from './internship.types'
import { buildInternshipListView } from './model/internship-list-view'
import { getInternshipListStatusPresentation } from './model/internship-list-status'
import { InternshipRowActions } from './components/InternshipRowActions'

export function InternshipListPage({ role }: { role: UserRole }) {
  const { departmentId } = useAdminDepartment()
  const query = useInternships(role === 'ADMIN' ? departmentId : undefined)
  const companies = useCompanies(role !== 'ADMINISTRATIVE')
  const client = useQueryClient()
  const [createOpen, setCreateOpen] = useState(false)
  const [draft, setDraft] = useState({ companyId: '', startDate: '', endDate: '' })
  const createDraft = useMutation({
    mutationFn: () => createInternshipDraft(draft),
    onSuccess: () => {
      setCreateOpen(false)
      void invalidateDomainQueries(client, [queryKeys.internships.all])
    },
  })
  const table = useTableUrlState()
  const isStudent = role === 'STUDENT'
  const { rows, pageRows, totalPages } = buildInternshipListView({
    internships: query.data ?? [],
    companies: companies.data ?? [],
    search: table.search,
    sort: table.sort,
    page: table.page,
    pageSize: table.pageSize,
  })
  const columns = [
    ...(role === 'ACADEMIC'
      ? [
          {
            key: 'student',
            header: 'Öğrenci',
            render: (row: InternshipListItem) =>
              row.studentName
                ? `${row.studentName}${row.studentNumber ? ` · ${row.studentNumber}` : ''}`
                : row.studentId ?? '—',
          },
        ]
      : []),
    {
      key: 'company',
      header: 'Kurum',
      render: (row: InternshipListItem) => row.companyName ?? 'Kurum bilgisi bekleniyor',
    },
    {
      key: 'period',
      header: 'Tarih aralığı',
      render: (row: InternshipListItem) => `${row.startDate} — ${row.endDate}`,
    },
    {
      key: 'status',
      header: 'Durum',
      render: (row: InternshipListItem) => {
        const status = getInternshipListStatusPresentation(row.status)

        return (
          <Badge variant={status.variant}>
            {status.label}
            {status.includeOngoingDescription ? (
              <span className="sr-only">Devam ediyor</span>
            ) : null}
          </Badge>
        )
      },
    },
    {
      key: 'actions',
      header: 'İşlem',
      render: (row: InternshipListItem) => <InternshipRowActions row={row} role={role} />,
    },
  ]

  return (
    <>
      <DocumentTitle title={isStudent ? 'Stajlarım' : 'Staj başvuruları'} />
      <PageHeader
        title={isStudent ? 'Stajlarım' : 'Staj başvuruları'}
        description={
          isStudent
            ? 'Başvurularınızı ve devam eden stajlarınızı takip edin.'
            : 'Bölüm kapsamındaki staj süreçlerini durumlarına göre inceleyin.'
        }
        actions={
          isStudent ? (
            <Button onClick={() => setCreateOpen(true)}>Yeni staj başvurusu</Button>
          ) : undefined
        }
      />
      {isStudent && createOpen ? (
        <Panel className="mb-4" title="Taslak staj başvurusu">
          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="Kurum ID"
              value={draft.companyId}
              onChange={(event) => setDraft({ ...draft, companyId: event.target.value })}
            />
            <Input
              label="Başlangıç"
              type="date"
              value={draft.startDate}
              onChange={(event) => setDraft({ ...draft, startDate: event.target.value })}
            />
            <Input
              label="Bitiş"
              type="date"
              value={draft.endDate}
              onChange={(event) => setDraft({ ...draft, endDate: event.target.value })}
            />
          </div>
          <div className="mt-4 flex gap-2">
            <Button loading={createDraft.isPending} onClick={() => void createDraft.mutateAsync()}>
              Taslağı oluştur
            </Button>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Vazgeç
            </Button>
          </div>
        </Panel>
      ) : null}
      <Panel>
        <DataToolbar
          search={{
            value: table.search,
            onChange: (value) => table.update({ search: value }),
            placeholder: 'Kurum adı veya durum ara',
          }}
          filters={
            <Select
              label="Sırala"
              value={table.sort}
              onChange={(event) => table.update({ sort: event.target.value })}
              options={[
                { value: 'date', label: 'Başlangıç tarihi' },
                { value: 'status', label: 'Durum' },
              ]}
              placeholder="Sıralama"
            />
          }
        />
        {query.isFetching && !query.isLoading ? (
          <p className="mb-2 text-xs text-gray-500" role="status">
            Liste güncelleniyor…
          </p>
        ) : null}
        {query.isRefetchError && rows.length > 0 ? (
          <p className="mb-2 text-sm text-red" role="alert">
            Son güncelleme alınamadı; gösterilen veriler korunuyor.
          </p>
        ) : null}
        <div className="mt-4">
          {query.isLoading ? (
            <LoadingState label="Stajlar yükleniyor" />
          ) : query.isError ? (
            <ErrorState
              title="Stajlar alınamadı"
              message="Liste yüklenirken bir sorun oluştu."
              onRetry={() => void query.refetch()}
            />
          ) : rows.length === 0 ? (
            <EmptyState
              title={table.search ? 'Sonuç bulunamadı' : 'Kayıt bulunamadı'}
              message={
                table.search
                  ? 'Arama ölçütünü değiştirip tekrar deneyin.'
                  : 'Bu kapsamda görüntülenecek staj kaydı bulunmuyor.'
              }
            />
          ) : (
            <>
              <Table columns={columns} data={pageRows} rowKey={(row) => row.id} caption="Staj kayıtları" />
              <Pagination
                className="mt-4 justify-end"
                page={Math.min(table.page, totalPages)}
                totalPages={totalPages}
                onPageChange={(page) => table.update({ page })}
              />
            </>
          )}
        </div>
      </Panel>
    </>
  )
}
