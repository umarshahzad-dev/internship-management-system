import { FileDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, Button, Table } from '../../../components/ui'
import type { TableColumn } from '../../../components/ui/Table'
import type { SgkItemContext } from './SgkProcessingModal'

export interface SgkQueueItem extends SgkItemContext {
  documentPath?: string | null
  internshipStatus?: string
}

interface AdministrativeSgkQueueTableProps {
  rows: SgkQueueItem[]
  onComplete: (row: SgkQueueItem) => void
  onPreview: (row: SgkQueueItem) => void
  onDownloadDocument: (row: SgkQueueItem) => void
}

export function AdministrativeSgkQueueTable({
  rows,
  onComplete,
  onPreview,
  onDownloadDocument,
}: AdministrativeSgkQueueTableProps) {
  const columns: TableColumn<SgkQueueItem>[] = [
    {
      key: 'studentName',
      header: 'ÖĞRENCİ ADI',
      render: (row) =>
        row.studentName && row.studentId ? (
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
      render: (row) => (
        <span className="tabular-nums text-gray-700">
          {row.studentNumber || '—'}
        </span>
      ),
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
      key: 'companyName',
      header: 'FİRMA',
      render: (row) => (
        <span className="font-medium text-gray-800">
          {row.companyName || '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'SGK DURUMU',
      render: (row) => {
        const variant =
          row.status === 'ACTIVE'
            ? 'success'
            : row.status === 'SUBMITTED'
              ? 'warning'
              : 'danger'
        const label =
          row.status === 'ACTIVE'
            ? 'Aktif'
            : row.status === 'SUBMITTED'
              ? 'Gönderildi'
              : 'Bekliyor'
        return <Badge variant={variant}>{label}</Badge>
      },
    },
    {
      key: 'actions',
      header: 'İŞLEMLER',
      render: (row) => (
        <div className="flex items-center gap-2">
          {row.status !== 'ACTIVE' ? (
            <Button
              variant="primary"
              className="text-xs"
              onClick={() => onComplete(row)}
            >
              SGK Kaydını Tamamla
            </Button>
          ) : (
            <span className="text-xs text-emerald-700 font-semibold">
              Tamamlandı
            </span>
          )}
          {row.documentPath ? (
            <>
              <button
                type="button"
                onClick={() => onPreview(row)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-navy underline hover:text-red transition"
              >
                Görüntüle
              </button>
              <button
                type="button"
                onClick={() => onDownloadDocument(row)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-navy underline hover:text-red transition"
                title="SGK İşe Giriş Bildirgesini İndir"
              >
                <FileDown className="h-4 w-4" aria-hidden="true" />
                <span>Belgeyi İndir</span>
              </button>
            </>
          ) : null}
        </div>
      ),
    },
  ]

  return (
    <Table
      caption="SGK işlem kuyruğu"
      columns={columns}
      data={rows}
      rowKey={(row) => row.id}
    />
  )
}
