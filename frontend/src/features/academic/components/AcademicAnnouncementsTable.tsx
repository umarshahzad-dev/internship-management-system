import { Badge, Button, Table } from '../../../components/ui'
import type { TableColumn } from '../../../components/ui'
import type { Announcement } from '../../announcement'

interface AcademicAnnouncementsTableProps {
  items: Announcement[]
  onEdit: (announcement: Announcement) => void
  onDelete: (id: string) => void
}

export function AcademicAnnouncementsTable({
  items,
  onEdit,
  onDelete,
}: AcademicAnnouncementsTableProps) {
  const columns: TableColumn<Announcement>[] = [
    {
      key: 'title',
      header: 'BAŞLIK',
      render: (item) => (
        <div>
          <p className="font-semibold text-gray-900">{item.title}</p>
          <p className="text-xs text-gray-500 line-clamp-1">{item.content}</p>
        </div>
      ),
    },
    {
      key: 'createdAt',
      header: 'YAYIN TARİHİ',
      render: (item) => (
        <span className="text-xs text-gray-600 tabular-nums">
          {item.createdAt ? new Date(item.createdAt).toLocaleDateString('tr-TR') : '—'}
        </span>
      ),
    },
    {
      key: 'isActive',
      header: 'DURUM',
      render: (item) => (
        <Badge variant={item.isActive !== false ? 'success' : 'neutral'}>
          {item.isActive !== false ? 'Yayında' : 'Taslak'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'İŞLEMLER',
      render: (item) => (
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => onEdit(item)}>
            Düzenle
          </Button>
          <Button variant="danger" onClick={() => onDelete(item.id)}>
            Sil
          </Button>
        </div>
      ),
    },
  ]

  return <Table columns={columns} data={items} />
}
