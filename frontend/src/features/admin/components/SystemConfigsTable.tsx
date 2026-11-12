import { Button, Table } from '../../../components/ui'
import type { TableColumn } from '../../../components/ui/Table'
import type { SystemConfig } from '../api/system-configs'

interface SystemConfigsTableProps {
  rows: SystemConfig[]
  isAdmin: boolean
  departmentId: string
  maintenance: boolean | null
  visibleValue: (row: SystemConfig) => string
  onToggleMaintenance: (row: SystemConfig) => void
  onEdit: (row: SystemConfig) => void
  onRemoveOverride: (row: SystemConfig) => void
}

export function SystemConfigsTable({
  rows,
  isAdmin,
  departmentId,
  maintenance,
  visibleValue,
  onToggleMaintenance,
  onEdit,
  onRemoveOverride,
}: SystemConfigsTableProps) {
  const columns: TableColumn<SystemConfig>[] = [
    { key: 'key', header: 'Anahtar' },
    {
      key: 'value',
      header: 'Değer',
      render: (row) => (
        <span className="flex items-center gap-2">
          {row.key === 'MAINTENANCE_MODE' ? (
            <input
              aria-label="Bakım modu"
              type="checkbox"
              checked={Boolean(maintenance ?? visibleValue(row) === 'true')}
              disabled={!isAdmin}
              onChange={() => onToggleMaintenance(row)}
            />
          ) : null}
          {visibleValue(row)}
          {row.isOverridden ? <span className="rounded bg-yellow-100 px-1.5 py-0.5 text-xs">Özel Değer</span> : null}
        </span>
      ),
    },
    {
      key: 'description',
      header: 'Açıklama',
      render: (row) => row.description ?? '—',
    },
    ...(isAdmin
      ? [
          {
            key: 'actions',
            header: 'İşlem',
            render: (row: SystemConfig) => (
              <span className="flex gap-2">
                <Button onClick={() => onEdit(row)}>Güncelle</Button>
                {departmentId && row.isOverridden ? (
                  <Button variant="outline" onClick={() => onRemoveOverride(row)}>
                    Varsayılana Dön
                  </Button>
                ) : null}
              </span>
            ),
          },
        ]
      : []),
  ]

  return <Table caption="Sistem ayarları" columns={columns} data={rows} rowKey={(row) => row.key} />
}
