import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Button,
  ConfirmDialog,
  DataToolbar,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Modal,
  PageHeader,
  Panel,
  Select,
} from '../../../components/ui'
import { DocumentTitle } from '../../../routes/pages'
import { useDepartments } from '../../departments'
import { useTableUrlState } from '../../shared'
import { fetchSystemConfigs } from '../api/system-configs'
import type { SystemConfig } from '../api/system-configs'
import { SystemConfigsTable } from '../components/SystemConfigsTable'
import { useSystemConfigActions } from '../hooks'

export function SystemConfigsPage({ role }: { role: 'ADMIN' | 'PUBLIC' | string }) {
  const isAdmin = role === 'ADMIN'
  const table = useTableUrlState()
  const { data: departments = [] } = useDepartments()

  const [departmentId, setDepartmentId] = useState('')

  const query = useQuery({
    queryKey: [
      'system-configs',
      {
        departmentId,
        role,
        search: table.search,
        page: table.page,
        pageSize: table.pageSize,
      },
    ],
    queryFn: () =>
      fetchSystemConfigs({
        isAdmin,
        departmentId,
        search: table.search,
        page: table.page,
        pageSize: table.pageSize,
      }),
  })

  const rows = (query.data?.items ?? []).filter((row) =>
    `${row.key} ${row.effectiveValue ?? row.value ?? ''} ${row.description ?? ''}`
      .toLocaleLowerCase('tr-TR')
      .includes(table.search.toLocaleLowerCase('tr-TR')),
  )

  const actions = useSystemConfigActions(departmentId, rows)

  const visibleValue = (row: SystemConfig) =>
    row.effectiveValue ?? row.value ?? row.globalValue ?? '—'

  return (
    <>
      <DocumentTitle title="Sistem Ayarları" />
      <PageHeader
        title="Sistem ayarları"
        description={
          isAdmin
            ? 'Kurum yapılandırmalarını güncelleyin.'
            : 'Yayınlanan yapılandırmaları görüntüleyin.'
        }
        backHref="/dashboard"
        backLabel="Panele dön"
      />
      <Panel>
        <DataToolbar
          search={{
            value: table.search,
            onChange: (next) => table.update({ search: next }),
            placeholder: 'Ayar ara',
          }}
          filters={
            isAdmin ? (
              <Select
                label="Kapsam"
                value={departmentId}
                placeholder="Tüm Üniversite"
                onChange={(event) => setDepartmentId(event.target.value)}
                options={[
                  { value: '', label: 'Tüm Üniversite' },
                  ...departments.map((department) => ({
                    value: department.id,
                    label: department.name,
                  })),
                ]}
              />
            ) : null
          }
        />
        {query.isLoading ? (
          <LoadingState label="Ayarlar yükleniyor" />
        ) : query.isError ? (
          <ErrorState
            title="Ayarlar alınamadı"
            message="Tekrar deneyin."
            onRetry={() => void query.refetch()}
          />
        ) : rows.length === 0 ? (
          <EmptyState
            title="Ayar bulunamadı"
            message="Arama ölçütünü değiştirip tekrar deneyin."
          />
        ) : (
          <SystemConfigsTable
            rows={rows}
            isAdmin={isAdmin}
            departmentId={departmentId}
            maintenance={actions.maintenance}
            visibleValue={visibleValue}
            onToggleMaintenance={(row) => actions.toggleMaintenance(visibleValue(row))}
            onEdit={actions.open}
            onRemoveOverride={actions.remove}
          />
        )}
      </Panel>

      <Modal
        open={Boolean(actions.editing)}
        title={`${actions.editing?.key ?? ''} güncelle`}
        onClose={actions.close}
      >
        <Input
          label="Değer"
          value={actions.value}
          onChange={(event) => actions.changeValue(event.target.value)}
          error={actions.error}
        />
        <Button
          className="mt-4"
          loading={actions.update.isPending}
          disabled={Boolean(actions.editing && actions.validationError)}
          onClick={actions.save}
        >
          Kaydet
        </Button>
      </Modal>

      <ConfirmDialog
        open={actions.maintenance !== null}
        title="Bakım modu"
        description="Sistemi bakım moduna almak istediğinizden emin misiniz? Tüm kullanıcılar (Yöneticiler hariç) sisteme erişemeyecek."
        confirmLabel="Devam et"
        variant="danger"
        onCancel={actions.cancelMaintenance}
        onConfirm={actions.confirmMaintenance}
      />
    </>
  )
}
