import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { Button, ConfirmDialog, DataToolbar, EmptyState, ErrorState, LoadingState, PageHeader, Panel, Pagination, Select } from '../../../components/ui'
import { DocumentTitle } from '../../../routes/pages'
import { useTableUrlState } from '../../shared'
import { useDepartments } from '../../departments'
import { fetchCalendarRows } from '../api/calendar'
import { HolidayFormModal, TermFormModal } from '../components/CalendarEntryFormModals'
import { CalendarEntriesTable } from '../components/CalendarEntriesTable'
import { useCalendarEntryActions } from '../hooks'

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

  const yearOptions = Array.from(new Set(rows.map((row) => String(row.termName ?? row.holidayDate ?? '').slice(0, 4)).filter(Boolean))).sort()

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
            <CalendarEntriesTable
              tab={tab}
              rows={rows}
              departments={departments}
              onEditTerm={actions.openTerm}
              onDeleteTerm={(id) => actions.requestDelete(id, 'term')}
              onEditHoliday={actions.openHoliday}
              onDeleteHoliday={(id) => actions.requestDelete(id, 'holiday')}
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
