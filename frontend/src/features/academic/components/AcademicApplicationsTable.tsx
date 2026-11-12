import { Eye } from 'lucide-react'
import { Button, Table } from '../../../components/ui'
import type { TableColumn } from '../../../components/ui/Table'
import type { ApplicationListItem } from '../api'
import { AcademicApplicationStatusBadge } from './AcademicApplicationStatusBadge'

interface AcademicApplicationsTableProps {
  applications: ApplicationListItem[]
  onReview: (applicationId: string) => void
}

export function AcademicApplicationsTable({ applications, onReview }: AcademicApplicationsTableProps) {
  const columns: TableColumn<ApplicationListItem>[] = [
    {
      key: 'studentNumber',
      header: 'ÖĞRENCİ NO',
      render: (row) => (
        <span className="font-mono text-sm font-semibold text-navy">{row.studentNumber}</span>
      ),
    },
    {
      key: 'studentName',
      header: 'AD SOYAD',
      render: (row) => (
        <span className="font-semibold text-gray-900">{row.studentName}</span>
      ),
    },
    {
      key: 'companyName',
      header: 'FİRMA',
      render: (row) => <span className="text-gray-700">{row.companyName}</span>,
    },
    {
      key: 'dates',
      header: 'TARİH ARALIĞI',
      render: (row) => (
        <span className="tabular-nums text-xs text-gray-600">
          {row.startDate} &rarr; {row.endDate}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'DURUM',
      render: (row) => <AcademicApplicationStatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'İŞLEMLER',
      render: (row) => (
        <Button
          variant="outline"
          onClick={() => onReview(row.id)}
          className="flex items-center gap-1.5"
        >
          <Eye className="h-3.5 w-3.5" />
          <span>İncele</span>
        </Button>
      ),
    },
  ]

  return <Table columns={columns} data={applications} />
}
