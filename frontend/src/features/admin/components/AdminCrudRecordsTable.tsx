import { Button, Table } from '../../../components/ui'
import type { TableColumn } from '../../../components/ui/Table'
import type { AdminCrudDomain, AdminCrudField, AdminCrudRow } from '../crud-config'

interface AdminCrudRecordsTableProps {
  domain: AdminCrudDomain
  caption: string
  fields: AdminCrudField[]
  rows: AdminCrudRow[]
  onEdit: (row: AdminCrudRow) => void
  onDelete: (id: string) => void
  onVerify: (id: string) => void
  onActivate: (id: string) => void
  onDeactivate: (id: string) => void
  isVerifying: boolean
  isActivating: boolean
  isDeactivating: boolean
}

export function AdminCrudRecordsTable({
  domain,
  caption,
  fields,
  rows,
  onEdit,
  onDelete,
  onVerify,
  onActivate,
  onDeactivate,
  isVerifying,
  isActivating,
  isDeactivating,
}: AdminCrudRecordsTableProps) {
  const columns: TableColumn<AdminCrudRow>[] =
    domain === 'companies'
      ? [
          { key: 'name', header: 'Firma adı' },
          { key: 'taxNumber', header: 'Vergi no' },
          { key: 'sgkNumber', header: 'SGK no' },
          { key: 'industry', header: 'Sektör' },
          { key: 'city', header: 'Şehir' },
          { key: 'contactPerson', header: 'İrtibat kişisi' },
          {
            key: 'isVerified',
            header: 'Doğrulandı',
            render: (row) => (row.isVerified ? '✓' : '—'),
          },
          {
            key: 'actions',
            header: 'İşlemler',
            render: (row) => {
              const id = String(row.id)

              return (
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => onEdit(row)}>
                    Düzenle
                  </Button>
                  {!row.isVerified ? (
                    <Button
                      variant="outline"
                      loading={isVerifying}
                      onClick={() => onVerify(id)}
                    >
                      Doğrula
                    </Button>
                  ) : null}
                  {row.isActive === false ? (
                    <Button
                      variant="success"
                      loading={isActivating}
                      onClick={() => onActivate(id)}
                    >
                      Aktifleştir
                    </Button>
                  ) : (
                    <Button
                      variant="danger"
                      loading={isDeactivating}
                      onClick={() => onDeactivate(id)}
                    >
                      Pasifleştir
                    </Button>
                  )}
                </div>
              )
            },
          },
        ]
      : [
          ...fields
            .filter((field) => field.type !== 'checkbox')
            .map((field) => ({
              key: field.key,
              header: field.label,
              render: (row: AdminCrudRow) => String(row[field.key] ?? '—') || '—',
            })),
          {
            key: 'actions',
            header: 'İşlemler',
            render: (row: AdminCrudRow) => (
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => onEdit(row)}>
                  Düzenle
                </Button>
                <Button variant="danger" onClick={() => onDelete(String(row.id))}>
                  Sil
                </Button>
              </div>
            ),
          },
        ]

  return <Table caption={caption} columns={columns} data={rows} rowKey={(row) => String(row.id)} />
}
