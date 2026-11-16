import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { Button, ConfirmDialog, DataToolbar, EmptyState, ErrorState, LoadingState, PageHeader, Panel, Pagination, Select, Table } from '../../../components/ui'
import { DocumentTitle } from '../../../routes/pages'
import { useTableUrlState } from '../../shared'
import { useDepartments } from '../../departments'
import { fetchCalendarRows } from '../api/calendar'
import type { CalendarRow } from '../api/calendar'
import { HolidayFormModal, TermFormModal } from '../components/CalendarEntryFormModals'
import { useCalendarEntryActions } from '../hooks'

type Row = CalendarRow

export function CalendarHolidaysPage() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'holidays' ? 'holidays' : 'terms'
  const table = useTableUrlState()
  const actions = useCalendarEntryActions()
  const { data: departments = [] } = useDepartments()

  const query = useQuery({
    queryKey: ['calendar', tab, table.search, table.page, table.pageSize, table.sortDir, table.filters.year],
    queryFn: () => fetchCalendarRows({ tab, search: table.search, year: table.filters.year, page: table.page, pageSize: table.pageSize, sortDir: table.sortDir })
  })

  const rows = query.data?.items ?? []
  const totalPages = Math.max(1, Math.ceil((query.data?.total ?? rows.length) / table.pageSize))

  const statusBadge = (row: Row) => {
    const today = new Date().toISOString().slice(0, 10)
    const start = String(row.internshipStart ?? '')
    const end = String(row.internshipEnd ?? '')
    if (today < start) {
      return <span className="inline-flex items-center rounded bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">Gelecek</span>
    }
    if (today > end) {
      return <span className="inline-flex items-center rounded bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-700">Geçmiş</span>
    }
    return <span className="inline-flex items-center rounded bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">Aktif</span>
  }

  const yearOptions = Array.from(new Set(rows.map((row) => String(row.termName ?? row.holidayDate ?? '').slice(0, 4)).filter(Boolean))).sort()

  const termColumns = [
    { key: 'termName', header: 'DÖNEM ADI' },
    { key: 'application', header: 'BAŞVURU (Başlangıç–Bitiş)', render: (r: Row) => `${r.applicationStart ?? '—'} – ${r.applicationEnd ?? '—'}` },
    { key: 'internship', header: 'STAJ (Başlangıç–Bitiş)', render: (r: Row) => `${r.internshipStart ?? '—'} – ${r.internshipEnd ?? '—'}` },
    { key: 'status', header: 'DURUM', render: statusBadge },
    {
      key: 'actions',
      header: 'İŞLEMLER',
      render: (r: Row) => (
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => actions.openTerm(r)}>Düzenle</Button>
          <Button variant="danger" onClick={() => actions.requestDelete(String(r.id), 'term')}>Sil</Button>
        </div>
      ),
    },
  ]

  const holidayColumns = [
    { key: 'holidayDate', header: 'TARİH' },
    { key: 'name', header: 'AÇIKLAMA' },
    {
      key: 'departmentId',
      header: 'KAPSAM',
      render: (r: Row) => r.departmentId ? departments.find((d) => d.id === r.departmentId)?.name ?? '—' : 'Tüm Üniversite',
    },
    {
      key: 'actions',
      header: 'İŞLEMLER',
      render: (r: Row) => (
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => actions.openHoliday(r)}>Düzenle</Button>
          <Button variant="danger" onClick={() => actions.requestDelete(String(r.id), 'holiday')}>Sil</Button>
        </div>
      ),
    },
  ]

  return (
    <>
      <DocumentTitle title="Akademik Takvim ve Tatiller" />
      <PageHeader title="Akademik Takvim ve Tatiller" description="Kurum genelindeki dönem ve resmi tatil tanımlarını yönetin." backHref="/dashboard" backLabel="Panele dön" />
      <Panel>
        <DataToolbar
          search={{ value: table.search, onChange: (value) => table.update({ search: value, page: 1 }), placeholder: 'Kayıtlarda ara' }}
          filters={
            <div className="w-36">
              <Select
                label="Yıl"
                value={String(table.filters.year ?? '')}
                onChange={(event) => table.update({ filters: { year: event.target.value }, page: 1 })}
                options={[{ value: '', label: 'Tümü' }, ...yearOptions.map((year) => ({ value: year, label: year }))]}
                placeholder="Tümü"
              />
            </div>
          }
          actions={
            <div className="flex gap-2">
              <Button onClick={() => actions.openTerm()}>+ Yeni Dönem Ekle</Button>
              <Button variant="secondary" onClick={() => actions.openHoliday()}>+ Yeni Tatil Ekle</Button>
            </div>
          }
        />
        <div className="mb-4 flex border-b">
          <button
            className={`px-4 py-2 text-sm font-medium ${tab === 'terms' ? 'border-b-2 border-navy font-semibold text-navy' : 'text-gray-500 hover:text-navy'}`}
            onClick={() => setParams((current) => { current.set('tab', 'terms'); return current })}
          >
            Akademik Dönemler
          </button>
          <button
            className={`px-4 py-2 text-sm font-medium ${tab === 'holidays' ? 'border-b-2 border-navy font-semibold text-navy' : 'text-gray-500 hover:text-navy'}`}
            onClick={() => setParams((current) => { current.set('tab', 'holidays'); return current })}
          >
            Resmi Tatiller
          </button>
        </div>
        {query.isLoading ? (
          <LoadingState label="Kayıtlar yükleniyor" />
        ) : query.isError ? (
          <ErrorState title="Kayıtlar alınamadı" message="Tekrar deneyin." onRetry={() => void query.refetch()} />
        ) : rows.length === 0 ? (
          <EmptyState title="Kayıt bulunamadı" message="Yeni kayıt eklemek için üstteki düğmeyi kullanın." />
        ) : (
          <>
            <Table
              caption={tab === 'terms' ? 'Akademik dönemler' : 'Resmi tatiller'}
              columns={tab === 'terms' ? termColumns : holidayColumns}
              data={rows}
              rowKey={(row) => String(row.id)}
            />
            <Pagination className="mt-4 justify-end" page={Math.min(table.page, totalPages)} totalPages={totalPages} onPageChange={(page) => table.update({ page })} />
          </>
        )}
      </Panel>
      <TermFormModal open={actions.termModal} row={actions.termEditing} onClose={actions.closeTerm} onSubmit={actions.save} loading={actions.savePending} />
      <HolidayFormModal open={actions.holidayModal} row={actions.holidayEditing} onClose={actions.closeHoliday} onSubmit={(form) => actions.save({ ...form, departmentId: form.departmentId || null })} loading={actions.savePending} />
      <ConfirmDialog
        open={Boolean(actions.deleting)}
        title={actions.deleting?.type === 'term' ? 'Akademik dönemi sil' : 'Resmi tatili sil'}
        description={actions.deleting?.type === 'term' ? 'Bu akademik dönem kaydı silinecek.' : 'Bu tatil kaydı silinecek.'}
        confirmLabel="Sil"
        variant="danger"
        loading={actions.removePending}
        onCancel={actions.cancelDelete}
        onConfirm={actions.remove}
      />
    </>
  )
}
