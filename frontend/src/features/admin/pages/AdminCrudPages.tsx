import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { listAdminRecords } from '../api/crud'
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  Panel,
  Pagination,
} from '../../../components/ui'
import { DocumentTitle } from '../../../components/ui'
import { useTableUrlState } from '../../shared'
import { AdminCrudFormModal } from '../components/AdminCrudFormModal'
import { AdminCrudRecordsTable } from '../components/AdminCrudRecordsTable'
import { AdminCompanyImportModal } from '../components/AdminCompanyImportModal'
import { AdminCrudToolbar } from '../components/AdminCrudToolbar'
import {
  useAdminCompanyActions,
  useAdminCompanyImport,
  useAdminCrudForm,
  type AdminCrudConfirmation,
} from '../hooks'
import {
  adminCrudConfigs as configs,
  type AdminCrudDomain,
  type AdminCrudRow,
} from '../crud-config'

export { adminCrudConfigs } from '../crud-config'

const EMPTY_ADMIN_CRUD_ROWS: AdminCrudRow[] = []

export function AdminCrudPage({ domain }: { domain: AdminCrudDomain }) {
  const config = configs[domain]
  const [params] = useSearchParams()
  const table = useTableUrlState()
  const editor = useAdminCrudForm(domain)
  const [confirmation, setConfirmation] = useState<AdminCrudConfirmation | null>(null)
  const [importModal, setImportModal] = useState(false)
  const companyImport = useAdminCompanyImport({ domain, closeModal: () => setImportModal(false) })

  const termActive = params.get('termActive') === 'true'
  const endpoint = config.listEndpoint ?? config.endpoint

  const query = useQuery({
    queryKey: [
      domain,
      endpoint,
      termActive,
      table.search,
      table.filters,
      table.page,
      table.pageSize,
      table.sort,
      table.sortDir,
    ],
    queryFn: () =>
      listAdminRecords<AdminCrudRow>(endpoint, {
        search: table.search || undefined,
        city: table.filters.city || undefined,
        industry: table.filters.industry || undefined,
        isVerified: table.filters.isVerified || undefined,
        termActive: termActive || undefined,
        page: table.page,
        pageSize: table.pageSize,
        sortBy: table.sort || undefined,
        sortDir: table.sortDir,
      }),
  })

  const rows = query.data?.items ?? EMPTY_ADMIN_CRUD_ROWS
  const totalPages = Math.max(1, Math.ceil((query.data?.total ?? 0) / table.pageSize))
  const facetCities = query.data?.facets?.cities
  const facetIndustries = query.data?.facets?.industries
  const cities = useMemo(
    () =>
      facetCities && facetCities.length > 0
        ? facetCities
        : [...new Set(rows.map((row) => String(row.city ?? '')).filter(Boolean))].sort(),
    [facetCities, rows],
  )
  const industries = useMemo(
    () =>
      facetIndustries && facetIndustries.length > 0
        ? facetIndustries
        : [...new Set(rows.map((row) => String(row.industry ?? '')).filter(Boolean))].sort(),
    [facetIndustries, rows],
  )

  const companyActions = useAdminCompanyActions({ domain, clearConfirmation: () => setConfirmation(null) })

  return (
    <>
      <DocumentTitle title={config.title} />
      <PageHeader
        title={config.title}
        description="Kurumsal katalog kayıtlarını yönetin."
        backHref="/dashboard"
        backLabel="Panele dön"
        actions={
          <div className="flex gap-2">
            <Button onClick={() => editor.open()}>Yeni kayıt ekle</Button>
            {domain === 'companies' ? (
              <Button variant="secondary" onClick={() => setImportModal(true)}>
                CSV İçe Aktar
              </Button>
            ) : null}
          </div>
        }
      />
      <Panel>
        <AdminCrudToolbar
          showCompanyFilters={domain === 'companies'}
          search={table.search}
          city={String(table.filters.city ?? '')}
          industry={String(table.filters.industry ?? '')}
          isVerified={String(table.filters.isVerified ?? '')}
          cities={cities}
          industries={industries}
          onSearchChange={(value) => table.update({ search: value, page: 1 })}
          onFilterChange={(key, value) => table.update({ filters: { [key]: value }, page: 1 })}
        />
        {query.isLoading ? (
          <LoadingState label="Kayıtlar yükleniyor" />
        ) : query.isError ? (
          <ErrorState title="Kayıtlar alınamadı" message="Tekrar deneyin." onRetry={() => void query.refetch()} />
        ) : rows.length === 0 ? (
          <EmptyState title="Kayıt bulunamadı" message="Yeni kayıt eklemek için üstteki düğmeyi kullanın." />
        ) : (
          <>
            <AdminCrudRecordsTable
              domain={domain}
              caption={config.title}
              fields={config.fields}
              rows={rows}
              onEdit={editor.open}
              onDelete={(id) => setConfirmation({ type: 'delete', id })}
              onVerify={(id) => setConfirmation({ type: 'verify', id })}
              onActivate={(id) => setConfirmation({ type: 'activate', id })}
              onDeactivate={(id) => setConfirmation({ type: 'deactivate', id })}
              isVerifying={companyActions.isVerifying}
              isActivating={companyActions.isActivating}
              isDeactivating={companyActions.isDeactivating}
            />
            <Pagination
              className="mt-4 justify-end"
              page={Math.min(table.page, totalPages)}
              totalPages={totalPages}
              onPageChange={(page) => table.update({ page })}
            />
          </>
        )}
      </Panel>

      <AdminCrudFormModal
        open={editor.modal}
        title={editor.editing ? 'Kaydı düzenle' : 'Yeni kayıt'}
        fields={config.fields}
        form={editor.values}
        errors={editor.errors}
        formError={editor.formError}
        isSaving={editor.save.isPending}
        onClose={editor.close}
        onFieldChange={editor.changeField}
        onCheckboxChange={editor.changeCheckbox}
        onSave={() => void editor.save.mutateAsync()}
      />

      <AdminCompanyImportModal
        open={importModal}
        file={companyImport.file}
        error={companyImport.error}
        isImporting={companyImport.importCompanies.isPending}
        onClose={() => setImportModal(false)}
        onFilesSelected={companyImport.chooseCsv}
        onDownloadTemplate={() => void companyImport.downloadTemplate()}
        onImport={() => void companyImport.importCompanies.mutateAsync()}
      />

      <ConfirmDialog
        open={Boolean(confirmation)}
        title={
          confirmation?.type === 'verify'
            ? 'Firma doğrulama'
            : confirmation?.type === 'deactivate'
            ? 'Firma pasifleştir'
            : confirmation?.type === 'activate'
            ? 'Firma aktifleştir'
            : 'Kaydı sil'
        }
        description={
          confirmation?.type === 'verify'
            ? 'Firma doğrulanacak.'
            : confirmation?.type === 'deactivate'
            ? 'Firma pasifleştirilecek ve öğrenciler staj başvurularında bu firmayı seçemeyecek.'
            : confirmation?.type === 'activate'
            ? 'Firma aktifleştirilecek ve öğrenciler bu firmayı seçebilecek.'
            : 'Bu kayıt silinecek.'
        }
        confirmLabel={
          confirmation?.type === 'verify'
            ? 'Doğrula'
            : confirmation?.type === 'deactivate'
            ? 'Pasifleştir'
            : confirmation?.type === 'activate'
            ? 'Aktifleştir'
            : 'Sil'
        }
        variant={confirmation?.type === 'activate' ? 'secondary' : 'danger'}
        loading={companyActions.isVerifying || companyActions.isDeactivating || companyActions.isActivating}
        onCancel={() => setConfirmation(null)}
        onConfirm={() => companyActions.confirm(confirmation)}
      />
    </>
  )
}
