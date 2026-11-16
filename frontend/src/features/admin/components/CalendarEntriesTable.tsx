import { Button, Table } from '../../../components/ui'
import type { DepartmentOption } from '../../departments'
import type { CalendarRow } from '../api/calendar'

type CalendarTab = 'terms' | 'holidays'

interface CalendarEntriesTableProps {
  tab: CalendarTab
  rows: CalendarRow[]
  departments: DepartmentOption[]
  onEditTerm: (row: CalendarRow) => void
  onDeleteTerm: (id: string) => void
  onEditHoliday: (row: CalendarRow) => void
  onDeleteHoliday: (id: string) => void
}

export function CalendarEntriesTable({
  tab,
  rows,
  departments,
  onEditTerm,
  onDeleteTerm,
  onEditHoliday,
  onDeleteHoliday,
}: CalendarEntriesTableProps) {
  const statusBadge = (row: CalendarRow) => {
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

  const termColumns = [
    { key: 'termName', header: 'DÖNEM ADI' },
    { key: 'application', header: 'BAŞVURU (Başlangıç–Bitiş)', render: (row: CalendarRow) => `${row.applicationStart ?? '—'} – ${row.applicationEnd ?? '—'}` },
    { key: 'internship', header: 'STAJ (Başlangıç–Bitiş)', render: (row: CalendarRow) => `${row.internshipStart ?? '—'} – ${row.internshipEnd ?? '—'}` },
    { key: 'status', header: 'DURUM', render: statusBadge },
    {
      key: 'actions',
      header: 'İŞLEMLER',
      render: (row: CalendarRow) => (
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => onEditTerm(row)}>Düzenle</Button>
          <Button variant="danger" onClick={() => onDeleteTerm(String(row.id))}>Sil</Button>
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
      render: (row: CalendarRow) => row.departmentId
        ? departments.find((department) => department.id === row.departmentId)?.name ?? '—'
        : 'Tüm Üniversite',
    },
    {
      key: 'actions',
      header: 'İŞLEMLER',
      render: (row: CalendarRow) => (
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => onEditHoliday(row)}>Düzenle</Button>
          <Button variant="danger" onClick={() => onDeleteHoliday(String(row.id))}>Sil</Button>
        </div>
      ),
    },
  ]

  return (
    <Table
      caption={tab === 'terms' ? 'Akademik dönemler' : 'Resmi tatiller'}
      columns={tab === 'terms' ? termColumns : holidayColumns}
      data={rows}
      rowKey={(row) => String(row.id)}
    />
  )
}
