import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, ConfirmDialog, DataToolbar, EmptyState, ErrorState, Input, LoadingState, Modal, PageHeader, Panel, Select, Table, useToast } from '../../../components/ui'
import { api, normalizeApiError, unwrapPaginatedResult } from '../../../lib/api'
import { DocumentTitle } from '../../../routes/pages'
import { useTableUrlState } from '../../shared/hooks/useTableUrlState'
import { useDepartments } from '../../departments/hooks/useDepartments'

interface SystemConfig { key: string; value?: string; globalValue?: string; effectiveValue?: string; description?: string; isOverridden?: boolean }
const validate = (key: string, value: string, configs: SystemConfig[]) => {
  if (key === 'ACADEMIC_YEAR' && !/^\d{4}-\d{4}$/.test(value)) return 'YYYY-YYYY formatı gerekli'
  if (key === 'ACTIVE_SEMESTER' && !['GÜZ', 'BAHAR', 'YAZ'].includes(value)) return 'GÜZ, BAHAR veya YAZ girin'
  if (['MIN_INTERNSHIP_DAYS', 'MAX_INTERNSHIP_DAYS'].includes(key) && (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > 365)) return '1-365 arasında sayı girin'
  const min = Number(configs.find((config) => config.key === 'MIN_INTERNSHIP_DAYS')?.effectiveValue ?? configs.find((config) => config.key === 'MIN_INTERNSHIP_DAYS')?.value)
  const max = Number(configs.find((config) => config.key === 'MAX_INTERNSHIP_DAYS')?.effectiveValue ?? configs.find((config) => config.key === 'MAX_INTERNSHIP_DAYS')?.value)
  if (key === 'MAX_INTERNSHIP_DAYS' && Number(value) < min) return 'Maksimum gün, minimum günden küçük olamaz'
  if (key === 'MIN_INTERNSHIP_DAYS' && max && Number(value) > max) return 'Minimum gün, maksimum günü aşamaz'
  return ''
}

export function SystemConfigsPage({ role }: { role: 'ADMIN' | 'PUBLIC' | string }) {
  const isAdmin = role === 'ADMIN'; const table = useTableUrlState(); const client = useQueryClient(); const { data: departments = [] } = useDepartments(); const { addToast } = useToast()
  const [departmentId, setDepartmentId] = useState(''); const [editing, setEditing] = useState<SystemConfig | null>(null); const [value, setValue] = useState(''); const [error, setError] = useState(''); const [maintenance, setMaintenance] = useState<boolean | null>(null)

  const query = useQuery({ queryKey: ['system-configs', { departmentId, role, search: table.search, page: table.page, pageSize: table.pageSize }], queryFn: async () => unwrapPaginatedResult((await api.get<SystemConfig[] | { items: SystemConfig[]; total: number; page: number; pageSize: number }>(isAdmin && departmentId ? '/system-configs/resolved' : isAdmin ? '/system-configs/admin' : '/system-configs/public', { params: { departmentId: departmentId || undefined, search: table.search || undefined, page: table.page, pageSize: table.pageSize } })).data) })
  const rows = (query.data?.items ?? []).filter((row) => `${row.key} ${row.effectiveValue ?? row.value ?? ''} ${row.description ?? ''}`.toLocaleLowerCase('tr-TR').includes(table.search.toLocaleLowerCase('tr-TR')))
  
  const update = useMutation({ 
    mutationFn: async ({ config, next }: { config: SystemConfig; next: string }) => departmentId ? api.put('/system-configs/override', { departmentId, key: config.key, value: next }) : api.patch(`/system-configs/${encodeURIComponent(config.key)}`, { value: next }), 
    onSuccess: async () => { setEditing(null); setError(''); addToast({ variant: 'success', title: 'Başarılı', message: 'Ayar güncellendi.' }); await client.invalidateQueries({ queryKey: ['system-configs'] }) }, 
    onError: (err) => { const msg = normalizeApiError(err).message; setError(msg); addToast({ variant: 'error', title: 'Hata', message: msg }) } 
  })

  const removeOverride = useMutation({ mutationFn: (config: SystemConfig) => api.delete('/system-configs/override', { params: { departmentId, key: config.key } }), onSuccess: async () => { addToast({ variant: 'success', title: 'Başarılı', message: 'Varsayılan ayara dönüldü.' }); await client.invalidateQueries({ queryKey: ['system-configs'] }) } })
  const open = (row: SystemConfig) => { setEditing(row); setValue(row.effectiveValue ?? row.value ?? row.globalValue ?? ''); setError('') }
  const visibleValue = (row: SystemConfig) => row.effectiveValue ?? row.value ?? row.globalValue ?? '—'
  
  return (
    <>
      <DocumentTitle title="Sistem Ayarları" />
      <PageHeader 
        title="Sistem ayarları" 
        description={isAdmin ? 'Kurum yapılandırmalarını güncelleyin.' : 'Yayınlanan yapılandırmaları görüntüleyin.'} 
        backHref="/dashboard" 
        backLabel="Panele dön" 
      />
      <Panel>
        <DataToolbar search={{ value: table.search, onChange: (next) => table.update({ search: next }), placeholder: 'Ayar ara' }} filters={isAdmin ? <Select label="Kapsam" value={departmentId} placeholder="Tüm Üniversite" onChange={(event) => setDepartmentId(event.target.value)} options={[{ value: '', label: 'Tüm Üniversite' }, ...departments.map((department) => ({ value: department.id, label: department.name }))]} /> : null} />
        {query.isLoading ? <LoadingState label="Ayarlar yükleniyor" /> : query.isError ? <ErrorState title="Ayarlar alınamadı" message="Tekrar deneyin." onRetry={() => void query.refetch()} /> : rows.length === 0 ? <EmptyState title="Ayar bulunamadı" message="Arama ölçütünü değiştirip tekrar deneyin." /> : <Table caption="Sistem ayarları" columns={[{ key: 'key', header: 'Anahtar' }, { key: 'value', header: 'Değer', render: (row: SystemConfig) => <span className="flex items-center gap-2">{row.key === 'MAINTENANCE_MODE' ? <input aria-label="Bakım modu" type="checkbox" checked={Boolean(maintenance ?? visibleValue(row) === 'true')} disabled={!isAdmin} onChange={() => setMaintenance((current) => !Boolean(current ?? visibleValue(row) === 'true'))} /> : null}{visibleValue(row)}{row.isOverridden ? <span className="rounded bg-yellow-100 px-1.5 py-0.5 text-xs">Özel Değer</span> : null}</span> }, { key: 'description', header: 'Açıklama', render: (row: SystemConfig) => row.description ?? '—' }, ...(isAdmin ? [{ key: 'actions', header: 'İşlem', render: (row: SystemConfig) => <span className="flex gap-2"><Button onClick={() => open(row)}>Güncelle</Button>{departmentId && row.isOverridden ? <Button variant="outline" onClick={() => void removeOverride.mutateAsync(row)}>Varsayılana Dön</Button> : null}</span> }] : [])]} data={rows} rowKey={(row) => row.key} />}
      </Panel>

      {/* Edit Config Modal */}
      <Modal open={Boolean(editing)} title={`${editing?.key ?? ''} güncelle`} onClose={() => setEditing(null)}>
        <Input label="Değer" value={value} onChange={(event) => { setValue(event.target.value); setError('') }} error={error} />
        <Button className="mt-4" loading={update.isPending} disabled={Boolean(editing && validate(editing.key, value, rows))} onClick={() => { if (!editing) return; const problem = validate(editing.key, value, rows); if (problem) { setError(problem); return } void update.mutateAsync({ config: editing, next: value }) }}>Kaydet</Button>
      </Modal>


      <ConfirmDialog open={maintenance !== null} title="Bakım modu" description="Sistemi bakım moduna almak istediğinizden emin misiniz? Tüm kullanıcılar (Yöneticiler hariç) sisteme erişemeyecek." confirmLabel="Devam et" variant="danger" onCancel={() => setMaintenance(null)} onConfirm={() => { setMaintenance(null); const row = rows.find((item) => item.key === 'MAINTENANCE_MODE'); if (row) void update.mutateAsync({ config: row, next: maintenance ? 'true' : 'false' }) }} />
    </>
  )
}
