import { Pencil, Trash2 } from 'lucide-react'
import { Badge, Button, Table } from '../../../components/ui'
import type { TableColumn } from '../../../components/ui/Table'
import type { DocumentTypeItem } from '../api'

interface AcademicDocumentTypesTableProps {
  documentTypes: DocumentTypeItem[]
  onEdit: (item: DocumentTypeItem) => void
  onDelete: (id: string) => void
}

export function AcademicDocumentTypesTable({
  documentTypes,
  onEdit,
  onDelete,
}: AcademicDocumentTypesTableProps) {
  const columns: TableColumn<DocumentTypeItem>[] = [
    {
      key: 'order',
      header: 'SIRA',
      render: (row) => (
        <span className="font-mono text-xs text-gray-500 font-bold">{row.displayOrder}</span>
      ),
    },
    {
      key: 'name',
      header: 'BELGE ADI',
      render: (row) => (
        <div>
          <span className="font-semibold text-gray-900">{row.name}</span>
          {row.description && (
            <p className="text-xs text-gray-500 line-clamp-1">{row.description}</p>
          )}
        </div>
      ),
    },
    {
      key: 'source',
      header: 'KAYNAK',
      render: (row) => (
        <Badge variant={row.source === 'SYSTEM_GENERATED' ? 'info' : 'neutral'}>
          {row.source === 'SYSTEM_GENERATED' ? 'Sistem Tarafından Üretilir' : 'Öğrenci Yükler'}
        </Badge>
      ),
    },
    {
      key: 'formats',
      header: 'İZİN VERİLEN FORMATLAR',
      render: (row) => (
        <span className="text-xs font-mono uppercase bg-gray-100 px-2 py-0.5 rounded text-gray-700">
          {row.allowedFileTypes?.join(', ') || 'PDF'}
        </span>
      ),
    },
    {
      key: 'size',
      header: 'MAKS BOYUT',
      render: (row) => (
        <span className="text-xs text-gray-600 tabular-nums">{row.maxFileSize} MB</span>
      ),
    },
    {
      key: 'required',
      header: 'ZORUNLULUK',
      render: (row) => (
        row.isRequired ? (
          <Badge variant="danger">Zorunlu Belge</Badge>
        ) : (
          <Badge variant="neutral">İsteğe Bağlı</Badge>
        )
      ),
    },
    {
      key: 'actions',
      header: 'İŞLEMLER',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            onClick={() => onEdit(row)}
            className="flex items-center gap-1"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Düzenle</span>
          </Button>
          <Button
            variant="danger"
            onClick={() => onDelete(row.id)}
            className="flex items-center gap-1"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Sil</span>
          </Button>
        </div>
      ),
    },
  ]

  return <Table columns={columns} data={documentTypes} />
}
