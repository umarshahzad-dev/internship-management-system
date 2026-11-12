import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { Button, ConfirmDialog, DataToolbar, EmptyState, ErrorState, LoadingState, PageHeader, Panel, Pagination, Select, Table, useToast } from '../../../components/ui'
import { DocumentTitle } from '../../../routes/pages'
import { useTableUrlState } from '../../shared/hooks/useTableUrlState'
import { useDepartments } from '../../departments/hooks/useDepartments'
import { deleteCalendarEntry, fetchCalendarRows, saveCalendarEntry } from '../api/calendar'
import type { CalendarRow } from '../api/calendar'
import { HolidayFormModal, TermFormModal } from '../components/CalendarEntryFormModals'

type Row = CalendarRow

export function CalendarHolidaysPage() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'holidays' ? 'holidays' : 'terms'
  const table = useTableUrlState()
  const client = useQueryClient()
  const { addToast } = useToast()
  const { data: departments = [] } = useDepartments()
  const [termModal, setTermModal] = useState(false)
  const [holidayModal, setHolidayModal] = useState(false)
  const [termEditing, setTermEditing] = useState<Row | null>(null)
  const [holidayEditing, setHolidayEditing] = useState<Row | null>(null)
  const [deleting, setDeleting] = useState<{ id: string; type: 'term' | 'holiday' } | null>(null)

  const query = useQuery({
    queryKey: ['calendar', tab, table.search, table.page, table.pageSize, table.sortDir, table.filters.year],
    queryFn: () => fetchCalendarRows({ tab, search: table.search, year: table.filters.year, page: table.page, pageSize: table.pageSize, sortDir: table.sortDir })
  })

  const save = useMutation({
    mutationFn: (payload: Row) => saveCalendarEntry(payload, holidayEditing, termEditing),
    onSuccess: async () => {
      setTermModal(false)
      setHolidayModal(false)
      setTermEditing(null)
      setHolidayEditing(null)
      addToast({ variant: 'success', title: 'Kayıt kaydedildi' })
      await client.invalidateQueries({ queryKey: ['calendar'] })
    },
    onError: (error: Error) => addToast({ variant: 'error', title: 'Kayıt kaydedilemedi', message: error.message }),
  })

  const remove = useMutation({
    mutationFn: ({ id, type }: { id: string; type: 'term' | 'holiday' }) => deleteCalendarEntry(id, type),
    onSuccess: async (_, variables) => {
      setDeleting(null)
      addToast({ variant: 'success', title: variables.type === 'term' ? 'Dönem silindi' : 'Tatil silindi' })
      await client.invalidateQueries({ queryKey: ['calendar'] })
    },
    onError: (error: Error) => addToast({ variant: 'error', title: 'Silme işlemi başarısız', message: error.message }),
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

  const openTerm = (row?: Row) => {
    setTermEditing(row ?? null)
    setTermModal(true)
  }

  const openHoliday = (row?: Row) => {
    setHolidayEditing(row ?? null)
    setHolidayModal(true)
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
          <Button variant="secondary" onClick={() => openTerm(r)}>Düzenle</Button>
          <Button variant="danger" onClick={() => setDeleting({ id: String(r.id), type: 'term' })}>Sil</Button>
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
          <Button variant="secondary" onClick={() => openHoliday(r)}>Düzenle</Button>
          <Button variant="danger" onClick={() => setDeleting({ id: String(r.id), type: 'holiday' })}>Sil</Button>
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
              <Button onClick={() => openTerm()}>+ Yeni Dönem Ekle</Button>
              <Button variant="secondary" onClick={() => openHoliday()}>+ Yeni Tatil Ekle</Button>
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
      <TermFormModal open={termModal} row={termEditing} onClose={() => setTermModal(false)} onSubmit={(form) => void save.mutateAsync(form)} loading={save.isPending} />
      <HolidayFormModal open={holidayModal} row={holidayEditing} onClose={() => setHolidayModal(false)} onSubmit={(form) => void save.mutateAsync({ ...form, departmentId: form.departmentId || null })} loading={save.isPending} />
      <ConfirmDialog
        open={Boolean(deleting)}
        title={deleting?.type === 'term' ? 'Akademik dönemi sil' : 'Resmi tatili sil'}
        description={deleting?.type === 'term' ? 'Bu akademik dönem kaydı silinecek.' : 'Bu tatil kaydı silinecek.'}
        confirmLabel="Sil"
        variant="danger"
        loading={remove.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => deleting ? void remove.mutateAsync(deleting) : undefined}
      />
    </>
  )
}
