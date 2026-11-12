import { Eye } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button, Table } from '../../../components/ui'
import type { TableColumn } from '../../../components/ui/Table'
import { AdministrativeInternshipStatusBadge } from './AdministrativeInternshipStatusBadge'

export interface InternshipArchiveItem {
  id: string
  internshipId: string
  studentId?: string | null
  studentName?: string
  studentNumber?: string | null
  companyName?: string
  taxNumber?: string
  sgkNumber?: string | null
  startDate?: string
  endDate?: string
  status?: string
  internshipStatus?: string
  documentPath?: string | null
}

interface AdministrativeInternshipsTableProps {
  rows: InternshipArchiveItem[]
  onView: (row: InternshipArchiveItem) => void
}

export function AdministrativeInternshipsTable({ rows, onView }: AdministrativeInternshipsTableProps) {
  const columns: TableColumn<InternshipArchiveItem>[] = [
    {
      key: 'studentName',
      header: 'ÖĞRENCİ ADI',
      render: (row) => row.studentName && row.studentId ? (
        <Link
          to={`/admin-staff/students/${row.studentId}/file`}
          className="font-semibold text-navy underline hover:text-red"
        >
          {row.studentName}
        </Link>
      ) : (
        <span>{row.studentName || '—'}</span>
      ),
    },
    {
      key: 'studentNumber',
      header: 'ÖĞRENCİ NUMARASI',
      render: (row) => <span className="tabular-nums text-gray-700">{row.studentNumber || '—'}</span>,
    },
    {
      key: 'companyName',
      header: 'FİRMA',
      render: (row) => <span className="font-medium text-gray-800">{row.companyName || '—'}</span>,
    },
    {
      key: 'dates',
      header: 'STAJ (BAŞLANGIÇ-BİTİŞ)',
      render: (row) => (
        <span className="tabular-nums text-gray-600">
          {row.startDate ? `${row.startDate} — ${row.endDate}` : '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'DURUM',
      render: (row) => (
        <AdministrativeInternshipStatusBadge status={row.internshipStatus || row.status} />
      ),
    },
    {
      key: 'actions',
      header: 'İŞLEMLER',
      render: (row) => (
        <Button
          variant="secondary"
          className="text-xs"
          onClick={() => onView(row)}
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Detay</span>
        </Button>
      ),
    },
  ]

  return (
    <Table
      caption="Bölüm staj arşivi"
      columns={columns}
      data={rows}
      rowKey={(row) => row.id}
    />
  )
}
