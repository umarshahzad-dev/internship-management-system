import { Button, Table } from '../../../components/ui'
import type { Announcement } from '../api/announcement.api'

interface AnnouncementTableProps {
  items: Announcement[]
  departments: Array<{ id: string; name: string }>
  onEdit: (announcement: Announcement) => void
  onDelete: (announcementId: string) => void
}

export function AnnouncementTable({
  items,
  departments,
  onEdit,
  onDelete,
}: AnnouncementTableProps) {
  const columns = [
    { key: 'title', header: 'Başlık' },
    {
      key: 'scope',
      header: 'Kapsam',
      render: (item: Announcement) =>
        item.departmentId
          ? departments.find((department) => department.id === item.departmentId)?.name ?? 'Bölüm'
          : 'Tüm Üniversite',
    },
    {
      key: 'createdAt',
      header: 'Yayın Tarihi',
      render: (item: Announcement) =>
        item.createdAt ? new Date(item.createdAt).toLocaleDateString('tr-TR') : '—',
    },
    {
      key: 'isActive',
      header: 'Durum',
      render: (item: Announcement) => (item.isActive === false ? 'Taslak' : 'Aktif'),
    },
    {
      key: 'actions',
      header: 'İşlemler',
      render: (item: Announcement) => (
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

  return (
    <Table
      caption="Duyurular"
      columns={columns}
      data={items}
      rowKey={(item) => item.id}
    />
  )
}
