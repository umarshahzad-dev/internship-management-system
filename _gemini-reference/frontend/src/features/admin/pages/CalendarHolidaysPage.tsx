import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { Button, ConfirmDialog, DataToolbar, EmptyState, ErrorState, Input, LoadingState, Modal, PageHeader, Panel, Pagination, Select, Table, useToast } from '../../../components/ui'
import { api, unwrapPaginatedResult } from '../../../lib/api'
import { DocumentTitle } from '../../../routes/pages'
import { useTableUrlState } from '../../shared/hooks/useTableUrlState'
import { DepartmentSelect } from '../../departments/components/DepartmentSelect'
import { useDepartments } from '../../departments/hooks/useDepartments'

type Row = Record<string, unknown> & { id?: string }
type TermForm = { termName: string; applicationStart: string; applicationEnd: string; internshipStart: string; internshipEnd: string }
type HolidayForm = { holidayDate: string; name: string; departmentId: string }
type TermKey = keyof TermForm
const emptyTerm: TermForm = { termName: '', applicationStart: '', applicationEnd: '', internshipStart: '', internshipEnd: '' }
const emptyHoliday: HolidayForm = { holidayDate: '', name: '', departmentId: '' }

function termValidation(form: TermForm): Partial<Record<TermKey, string>> {
  const errors: Partial<Record<TermKey, string>> = {}
  if (form.termName.trim().length < 3) errors.termName = 'Dönem adı en az 3 karakter olmalıdır'
  else if (form.termName.trim().length > 100) errors.termName = 'Dönem adı en fazla 100 karakter olabilir'
  if (!form.applicationStart) errors.applicationStart = 'Başvuru başlangıcı zorunludur'
  if (!form.applicationEnd) errors.applicationEnd = 'Başvuru bitişi zorunludur'
  if (!form.internshipStart) errors.internshipStart = 'Staj başlangıcı zorunludur'
  if (!form.internshipEnd) errors.internshipEnd = 'Staj bitişi zorunludur'
  if (form.applicationStart && form.applicationEnd && form.applicationEnd <= form.applicationStart) errors.applicationEnd = 'Başvuru bitişi başlangıçtan sonra olmalıdır'
  if (form.internshipStart && form.internshipEnd && form.internshipEnd <= form.internshipStart) errors.internshipEnd = 'Staj bitişi başlangıçtan sonra olmalıdır'
  return errors
}

function HolidayFormModal({ open, row, onClose, onSubmit, loading }: { open: boolean; row: Row | null; onClose: () => void; onSubmit: (form: HolidayForm) => void; loading: boolean }) {
  const [form, setForm] = useState<HolidayForm>(emptyHoliday)
  const [errors, setErrors] = useState<Partial<Record<'holidayDate' | 'name', string>>>({})
  const dateRef = useRef<HTMLInputElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setForm(row ? {
        holidayDate: String(row.holidayDate ?? ''),
        name: String(row.name ?? ''),
        departmentId: String(row.departmentId ?? ''),
      } : emptyHoliday)
      setErrors({})
    }
  }, [open, row])

  const valid = Boolean(form.holidayDate && form.name.trim().length >= 3 && form.name.trim().length <= 255)
  const submit = () => {
    const next: Partial<Record<'holidayDate' | 'name', string>> = {}
    if (!form.holidayDate) next.holidayDate = 'Tarih zorunludur'
    if (form.name.trim().length < 3) next.name = 'Açıklama en az 3 karakter olmalıdır'
    else if (form.name.trim().length > 255) next.name = 'Açıklama en fazla 255 karakter olabilir'
    setErrors(next)
    const first = Object.keys(next)[0]
    if (first === 'holidayDate') dateRef.current?.focus()
    else if (first === 'name') nameRef.current?.focus()
    if (Object.keys(next).length === 0) onSubmit(form)
  }

  return (
    <Modal open={open} title={row ? 'Resmi tatili düzenle' : 'Resmi tatil ekle'} onClose={onClose}>
      <div className="grid gap-3">
        <Input ref={dateRef} label="Tarih" type="date" value={form.holidayDate} error={errors.holidayDate} onChange={(event) => { setForm({ ...form, holidayDate: event.target.value }); setErrors({ ...errors, holidayDate: undefined }) }} />
        <Input ref={nameRef} label="Açıklama" value={form.name} error={errors.name} onChange={(event) => { setForm({ ...form, name: event.target.value }); setErrors({ ...errors, name: undefined }) }} />
        <DepartmentSelect value={form.departmentId} onChange={(departmentId) => setForm({ ...form, departmentId })} placeholder="Tüm Üniversite" />
        <Button loading={loading} disabled={loading || !valid} onClick={submit}>Kaydet</Button>
      </div>
    </Modal>
  )
}

function TermFormModal({ open, row, onClose, onSubmit, loading }: { open: boolean; row: Row | null; onClose: () => void; onSubmit: (form: TermForm) => void; loading: boolean }) {
  const [form, setForm] = useState<TermForm>(emptyTerm)
  const [errors, setErrors] = useState<Partial<Record<TermKey, string>>>({})
  const refs = useRef<Partial<Record<TermKey, HTMLInputElement | null>>>({})

  useEffect(() => {
    if (open) {
      setForm(row ? {
        termName: String(row.termName ?? ''),
        applicationStart: String(row.applicationStart ?? ''),
        applicationEnd: String(row.applicationEnd ?? ''),
        internshipStart: String(row.internshipStart ?? ''),
        internshipEnd: String(row.internshipEnd ?? ''),
      } : emptyTerm)
      setErrors({})
    }
  }, [open, row])

  const currentErrors = termValidation(form)
  const valid = Object.keys(currentErrors).length === 0
  const labels: Record<TermKey, string> = { termName: 'Dönem adı', applicationStart: 'Başvuru başlangıcı', applicationEnd: 'Başvuru bitişi', internshipStart: 'Staj başlangıcı', internshipEnd: 'Staj bitişi' }
  const submit = () => {
    const next = termValidation(form)
    setErrors(next)
    const first = Object.keys(next)[0] as TermKey | undefined
    if (first) refs.current[first]?.focus()
    else onSubmit(form)
  }

  return (
    <Modal open={open} title={row ? 'Akademik dönemi düzenle' : 'Akademik dönem ekle'} onClose={onClose}>
      <div className="grid gap-3">
        {(Object.keys(labels) as TermKey[]).map((key) => (
          <Input key={key} ref={(node) => { refs.current[key] = node }} label={labels[key]} type={key === 'termName' ? 'text' : 'date'} value={form[key]} error={errors[key]} onChange={(event) => { setForm((current) => ({ ...current, [key]: event.target.value })); setErrors((current) => ({ ...current, [key]: undefined })) }} />
        ))}
        <Button loading={loading} disabled={loading || !valid} onClick={submit}>Kaydet</Button>
      </div>
    </Modal>
  )
}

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

  const endpoint = tab === 'terms' ? '/calendars' : '/holidays'
  const query = useQuery({
    queryKey: ['calendar', tab, table.search, table.page, table.pageSize, table.sortDir, table.filters.year],
    queryFn: async () => unwrapPaginatedResult((await api.get<Row[] | { items: Row[]; total: number; page: number; pageSize: number }>(endpoint, { params: { search: table.search || undefined, year: table.filters.year || undefined, page: table.page, pageSize: table.pageSize, sortDir: table.sortDir } })).data)
  })

  const save = useMutation({
    mutationFn: (payload: Row) => {
      if (payload.holidayDate) {
        return holidayEditing ? api.patch(`/holidays/${String(holidayEditing.id)}`, payload) : api.post('/holidays', payload)
      }
      return termEditing ? api.patch(`/calendars/${String(termEditing.id)}`, payload) : api.post('/calendars', payload)
    },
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
    mutationFn: ({ id, type }: { id: string; type: 'term' | 'holiday' }) =>
      type === 'term' ? api.delete(`/calendars/${id}`) : api.delete(`/holidays/${id}`),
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
