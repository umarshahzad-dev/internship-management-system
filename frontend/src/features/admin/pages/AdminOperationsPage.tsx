import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Button,
  ConfirmDialog,
  DataToolbar,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  Panel,
  Pagination,
  Select,
} from '../../../components/ui'
import { useTableUrlState } from '../../shared'
import { useAuth } from '../../auth'
import { DocumentTitle } from '../../../routes/pages'
import { DepartmentSelect } from '../../departments'
import { AdminOperationFormModal } from '../components/AdminOperationFormModal'
import { AdminOperationsTable } from '../components/AdminOperationsTable'
import { AdminUserImportModal } from '../components/AdminUserImportModal'
import {
  fetchAdminOperationDepartments,
  fetchAdminOperations,
} from '../api/operations'
import { useAdminOperationActions, useAdminOperationForm, useAdminUserImport } from '../hooks'
// KTUN faculty-department structure loaded from ktunData

type Row = Record<string, unknown>
const roles = [
  { value: 'ADMIN', label: 'Yönetici' },
  { value: 'ACADEMIC', label: 'Akademisyen' },
  { value: 'ADMINISTRATIVE', label: 'İdari Personel' },
  { value: 'STUDENT', label: 'Öğrenci' },
]
export function AdminOperationsPage({ mode }: { mode: 'users' | 'departments' }) {
  const isUsers = mode === 'users'
  const table = useTableUrlState()
  const auth = useAuth()

  const [deletingDepartment, setDeletingDepartment] = useState<Row | null>(null)
  const operationForm = useAdminOperationForm(mode)

  const list = useQuery({
    queryKey: [mode, table.search, table.filters, table.page, table.pageSize, table.sort, table.sortDir],
    queryFn: () => fetchAdminOperations(mode, {
      search: table.search,
      role: table.filters.role,
      departmentId: table.filters.departmentId,
      page: table.page,
      pageSize: table.pageSize,
      sortBy: table.sort,
      sortDir: table.sortDir,
    }),
  })

  const departments = useQuery({
    queryKey: ['departments', 'options'],
    queryFn: fetchAdminOperationDepartments,
    enabled: isUsers,
  })

  const userImport = useAdminUserImport({
    setError: operationForm.setError,
    closeModal: () => operationForm.setModal(null),
  })
  const operationActions = useAdminOperationActions(() => setDeletingDepartment(null))

  const rows = list.data?.items ?? []
  const totalPages = Math.max(1, Math.ceil((list.data?.total ?? rows.length) / table.pageSize))

  return (
    <>
      <DocumentTitle title={isUsers ? 'Kullanıcılar' : 'Bölümler'} />
      <PageHeader
        title={isUsers ? 'Kullanıcı yönetimi' : 'Bölüm yönetimi'}
        description="Kurum kayıtlarını güvenli modallar ile yönetin."
        backHref="/dashboard"
        backLabel="Panele dön"
      />
      <Panel>
        <DataToolbar
          search={{
            value: table.search,
            onChange: (value) => table.update({ search: value, page: 1 }),
            placeholder: isUsers ? 'Ad Soyad veya e-posta ara' : 'Bölüm ara',
          }}
          filters={
            isUsers ? (
              <div className="flex gap-2">
                <Select
                  label="Rol"
                  value={String(table.filters.role ?? '')}
                  onChange={(event) => table.update({ filters: { role: event.target.value }, page: 1 })}
                  options={[{ value: '', label: 'Tüm roller' }, ...roles]}
                />
                <DepartmentSelect
                  value={String(table.filters.departmentId ?? '')}
                  onChange={(value) => table.update({ filters: { departmentId: value }, page: 1 })}
                  placeholder="Tüm bölümler"
                />
              </div>
            ) : null
          }
          actions={
            <div className="flex gap-2">
              <Button onClick={operationForm.openCreate}>{isUsers ? 'Yeni Kullanıcı Ekle' : 'Yeni Bölüm Ekle'}</Button>
              {isUsers ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    operationForm.openImport()
                  }}
                >
                  CSV İçe Aktar
                </Button>
              ) : null}
            </div>
          }
        />
        {list.isFetching && !list.isLoading ? <p className="mb-2 text-xs text-gray-500">Güncelleniyor…</p> : null}
        {list.isLoading ? (
          <LoadingState label="Kayıtlar yükleniyor" />
        ) : list.isError ? (
          <ErrorState title="Kayıtlar alınamadı" message="Tekrar deneyin." onRetry={() => void list.refetch()} />
        ) : rows.length === 0 ? (
          <EmptyState title="Kayıt bulunamadı" message="Yeni kayıt eklemek için üstteki düğmeyi kullanın." />
        ) : (
          <>
            <AdminOperationsTable
              mode={mode}
              rows={rows}
              departments={departments.data ?? []}
              roles={roles}
              currentUserId={auth.user?.id}
              onEdit={operationForm.openEdit}
              onToggleActive={(row) => void operationActions.toggleUserActive(row, auth.user?.id)}
              onDeleteDepartment={setDeletingDepartment}
            />
            <Pagination className="mt-4 justify-end" page={Math.min(table.page, totalPages)} totalPages={totalPages} onPageChange={(page) => table.update({ page })} />
          </>
        )}
      </Panel>

      <AdminOperationFormModal
        mode={mode}
        modal={operationForm.modal === 'create' || operationForm.modal === 'edit' ? operationForm.modal : null}
        form={operationForm.form}
        fieldErrors={operationForm.fieldErrors}
        error={operationForm.error}
        roles={roles}
        currentUserId={auth.user?.id}
        editingId={operationForm.editing?.id == null ? undefined : String(operationForm.editing.id)}
        formValid={operationForm.formValid}
        isSaving={operationForm.save.isPending}
        onFieldChange={operationForm.setField}
        onClose={() => operationForm.setModal(null)}
        onSave={() => void operationForm.save.mutateAsync()}
      />

      <AdminUserImportModal
        open={operationForm.modal === 'import'}
        file={userImport.file}
        error={operationForm.error}
        isImporting={userImport.importUsers.isPending}
        onClose={() => operationForm.setModal(null)}
        onDownloadTemplate={() => void userImport.downloadTemplate()}
        onFilesSelected={userImport.selectCsv}
        onImport={() => void userImport.importUsers.mutateAsync()}
      />

      <ConfirmDialog
        open={Boolean(deletingDepartment)}
        title="Bölümü Sil"
        description={`"${String(deletingDepartment?.name ?? '')}" bölümünü silmek istediğinize emin misiniz? Bölüme atanmış kullanıcı veya staj varsa işlem engellenecektir.`}
        confirmLabel="Sil"
        variant="danger"
        loading={operationActions.deleteDepartment.isPending}
        onCancel={() => setDeletingDepartment(null)}
        onConfirm={() => {
          if (deletingDepartment?.id) {
            void operationActions.deleteDepartment.mutateAsync(String(deletingDepartment.id))
          }
        }}
      />
    </>
  )
}
