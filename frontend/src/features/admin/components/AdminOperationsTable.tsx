import { Button, Table, type TableColumn } from '../../../components/ui'
import type { AdminOperationRow, AdminOperationsMode } from '../api/operations'

interface AdminOperationsTableProps {
  mode: AdminOperationsMode
  rows: AdminOperationRow[]
  departments: AdminOperationRow[]
  roles: { value: string; label: string }[]
  currentUserId?: string
  onEdit: (row: AdminOperationRow) => void
  onToggleActive: (row: AdminOperationRow) => void
  onDeleteDepartment: (row: AdminOperationRow) => void
}

export function AdminOperationsTable({
  mode,
  rows,
  departments,
  roles,
  currentUserId,
  onEdit,
  onToggleActive,
  onDeleteDepartment,
}: AdminOperationsTableProps) {
  const isUsers = mode === 'users'
  const columns: TableColumn<AdminOperationRow>[] = isUsers
    ? [
        {
          key: 'name',
          header: 'Ad Soyad',
          render: (row) => `${String(row.firstName ?? '')} ${String(row.lastName ?? '')}`.trim() || '—',
        },
        { key: 'email', header: 'E-posta' },
        {
          key: 'role',
          header: 'Rol',
          render: (row) => roles.find((option) => option.value === row.role)?.label ?? String(row.role ?? '—'),
        },
        {
          key: 'department',
          header: 'Bölüm',
          render: (row) => String(row.role === 'ADMIN' ? '—' : departments.find((department) => department.id === row.departmentId)?.name ?? '—'),
        },
        { key: 'isActive', header: 'Durum', render: (row) => (row.isActive === false ? 'Pasif' : 'Aktif') },
        {
          key: 'actions',
          header: 'İşlemler',
          render: (row) => (
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => onEdit(row)}>
                Düzenle
              </Button>
              {String(row.id) !== String(currentUserId) ? (
                <Button variant={row.isActive === false ? 'outline' : 'secondary'} onClick={() => onToggleActive(row)}>
                  {row.isActive === false ? 'Aktifleştir' : 'Pasife Al'}
                </Button>
              ) : null}
            </div>
          ),
        },
      ]
    : [
        { key: 'name', header: 'Bölüm' },
        { key: 'facultyName', header: 'Fakülte' },
        {
          key: 'days',
          header: 'Staj Günleri',
          render: (row) => (
            <span className="text-xs font-semibold px-2 py-1 bg-slate-100 rounded text-slate-700">
              {String(row.minInternshipDays ?? 20)} – {String(row.maxInternshipDays ?? 60)} gün
            </span>
          ),
        },
        {
          key: 'actions',
          header: 'İşlemler',
          render: (row) => (
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => onEdit(row)}>
                Düzenle
              </Button>
              <Button variant="danger" onClick={() => onDeleteDepartment(row)}>
                Sil
              </Button>
            </div>
          ),
        },
      ]

  return (
    <Table
      caption={isUsers ? 'Kullanıcılar' : 'Bölümler'}
      columns={columns}
      data={rows}
      rowKey={(row, index) => String(row.id ?? index)}
    />
  )
}
