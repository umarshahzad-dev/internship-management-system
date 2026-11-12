import { FileSignature } from 'lucide-react'
import { Button, Table } from '../../../components/ui'
import type { EvaluationListItem } from '../api'
import { EmployerEvaluationStatusBadge } from './AcademicEmployerEvaluationSummary'

type AcademicEvaluationQueueTableProps = {
  evaluations: EvaluationListItem[]
  onSelect: (internshipId: string) => void
}

export function AcademicEvaluationQueueTable({
  evaluations,
  onSelect,
}: AcademicEvaluationQueueTableProps) {
  const columns = [
    {
      key: 'student',
      header: 'ÖĞRENCİ',
      render: (row: EvaluationListItem) => (
        <div>
          <p className="font-semibold text-gray-900">{row.studentName}</p>
          <p className="font-mono text-xs text-gray-500">{row.studentNumber}</p>
        </div>
      ),
    },
    {
      key: 'company',
      header: 'FİRMA',
      render: (row: EvaluationListItem) => (
        <span className="text-gray-700 font-medium">{row.companyName}</span>
      ),
    },
    {
      key: 'endDate',
      header: 'BİTİŞ TARİHİ',
      render: (row: EvaluationListItem) => (
        <span className="tabular-nums text-xs text-gray-600">{row.endDate}</span>
      ),
    },
    {
      key: 'status',
      header: 'İŞVEREN DEĞERLENDİRMESİ',
      render: (row: EvaluationListItem) => (
        <EmployerEvaluationStatusBadge status={row.employerEvaluationStatus} />
      ),
    },
    {
      key: 'actions',
      header: 'İŞLEMLER',
      render: (row: EvaluationListItem) => (
        <Button
          variant="primary"
          onClick={() => onSelect(row.internshipId)}
          className="flex items-center gap-1.5"
        >
          <FileSignature className="h-3.5 w-3.5" />
          <span>Değerlendir</span>
        </Button>
      ),
    },
  ]

  return <Table columns={columns} data={evaluations} />
}
