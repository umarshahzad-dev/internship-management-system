import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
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
  useToast,
} from '../../../components/ui'
import { normalizeApiError } from '../../../lib/api'
import { DocumentTitle } from '../../../routes/pages'
import { useDepartments } from '../../departments/hooks/useDepartments'
import { useTableUrlState } from '../../shared/hooks/useTableUrlState'
import {
  fetchSystemConfigs,
  removeSystemConfigOverride,
  saveSystemConfig,
} from '../api/system-configs'
import type { SystemConfig } from '../api/system-configs'
import { SystemConfigsTable } from '../components/SystemConfigsTable'
import { validateSystemConfigValue } from '../model/system-config-validation'

export function SystemConfigsPage({ role }: { role: 'ADMIN' | 'PUBLIC' | string }) {
  const isAdmin = role === 'ADMIN'
  const table = useTableUrlState()
  const client = useQueryClient()
  const { data: departments = [] } = useDepartments()
  const { addToast } = useToast()

  const [departmentId, setDepartmentId] = useState('')
  const [editing, setEditing] = useState<SystemConfig | null>(null)
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const [maintenance, setMaintenance] = useState<boolean | null>(null)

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

  const update = useMutation({
    mutationFn: async ({ config, next }: { config: SystemConfig; next: string }) =>
      saveSystemConfig(departmentId, config.key, next),
    onSuccess: async () => {
      setEditing(null)
      setError('')
      addToast({
        variant: 'success',
        title: 'Başarılı',
        message: 'Ayar güncellendi.',
      })
      await client.invalidateQueries({ queryKey: ['system-configs'] })
    },
    onError: (err) => {
      const message = normalizeApiError(err).message
      setError(message)
      addToast({ variant: 'error', title: 'Hata', message })
    },
  })

  const removeOverride = useMutation({
    mutationFn: (config: SystemConfig) =>
      removeSystemConfigOverride(departmentId, config.key),
    onSuccess: async () => {
      addToast({
        variant: 'success',
        title: 'Başarılı',
        message: 'Varsayılan ayara dönüldü.',
      })
      await client.invalidateQueries({ queryKey: ['system-configs'] })
    },
  })

  const open = (row: SystemConfig) => {
    setEditing(row)
    setValue(row.effectiveValue ?? row.value ?? row.globalValue ?? '')
    setError('')
  }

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
            maintenance={maintenance}
            visibleValue={visibleValue}
            onToggleMaintenance={(row) =>
              setMaintenance((current) =>
                !Boolean(current ?? visibleValue(row) === 'true'),
              )
            }
            onEdit={open}
            onRemoveOverride={(row) => void removeOverride.mutateAsync(row)}
          />
        )}
      </Panel>

      <Modal
        open={Boolean(editing)}
        title={`${editing?.key ?? ''} güncelle`}
        onClose={() => setEditing(null)}
      >
        <Input
          label="Değer"
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
            setError('')
          }}
          error={error}
        />
        <Button
          className="mt-4"
          loading={update.isPending}
          disabled={Boolean(
            editing && validateSystemConfigValue(editing.key, value, rows),
          )}
          onClick={() => {
            if (!editing) return

            const problem = validateSystemConfigValue(editing.key, value, rows)
            if (problem) {
              setError(problem)
              return
            }

            void update.mutateAsync({ config: editing, next: value })
          }}
        >
          Kaydet
        </Button>
      </Modal>

      <ConfirmDialog
        open={maintenance !== null}
        title="Bakım modu"
        description="Sistemi bakım moduna almak istediğinizden emin misiniz? Tüm kullanıcılar (Yöneticiler hariç) sisteme erişemeyecek."
        confirmLabel="Devam et"
        variant="danger"
        onCancel={() => setMaintenance(null)}
        onConfirm={() => {
          setMaintenance(null)
          const row = rows.find((item) => item.key === 'MAINTENANCE_MODE')
          if (row) {
            void update.mutateAsync({
              config: row,
              next: maintenance ? 'true' : 'false',
            })
          }
        }}
      />
    </>
  )
}
