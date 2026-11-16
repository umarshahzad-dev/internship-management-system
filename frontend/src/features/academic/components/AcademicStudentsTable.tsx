import { Link } from 'react-router-dom'
import { History } from 'lucide-react'
import { Button, Table } from '../../../components/ui'
import type { AcademicStudentListItem } from '../api/students'
import { AcademicInternshipStatusBadge } from './AcademicInternshipStatusBadge'

interface AcademicStudentsTableProps {
  students: AcademicStudentListItem[]
  onOpenHistory: (studentId: string) => void
}

export function AcademicStudentsTable({
  students,
  onOpenHistory,
}: AcademicStudentsTableProps) {
  const columns = [
    {
      key: 'studentNumber',
      header: 'ÖĞRENCİ NO',
      render: (row: AcademicStudentListItem) => (
        <span className="font-mono text-sm font-semibold text-navy">{row.studentNumber}</span>
      ),
    },
    {
      key: 'fullName',
      header: 'AD SOYAD',
      render: (row: AcademicStudentListItem) => (
        <span className="font-semibold text-gray-900">{row.fullName}</span>
      ),
    },
    {
      key: 'classYear',
      header: 'SINIF',
      render: (row: AcademicStudentListItem) => (
        <span className="text-xs text-gray-600">{row.classYear}</span>
      ),
    },
    {
      key: 'status',
      header: 'GÜNCEL STAJ DURUMU',
      render: (row: AcademicStudentListItem) => (
        <AcademicInternshipStatusBadge status={row.currentInternshipStatus} />
      ),
    },
    {
      key: 'lastDate',
      header: 'SON İŞLEM',
      render: (row: AcademicStudentListItem) => (
        <span className="text-xs text-gray-500 tabular-nums">
          {row.lastInternshipAt ? new Date(row.lastInternshipAt).toLocaleDateString('tr-TR') : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'İŞLEMLER',
      render: (row: AcademicStudentListItem) => (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenHistory(row.id)}
            className="flex items-center gap-1 text-xs"
          >
            <History className="h-3.5 w-3.5" />
            <span>Staj Geçmişi</span>
          </Button>
          <Link
            to={`/academic/students/${row.id}/file`}
            className="inline-flex items-center gap-1 rounded border border-navy/20 px-2 py-1 text-xs font-semibold text-navy hover:bg-navy/5"
          >
            Öğrenci Dosyası
          </Link>
        </div>
      ),
    },
  ]

  return <Table columns={columns} data={students} />
}
