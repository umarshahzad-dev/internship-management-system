import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { api, normalizeApiError, unwrapPaginatedResult } from '../../../lib/api'
import {
  activateCompany,
  createAdminRecord,
  deactivateCompany,
  importCompanyCsv,
  updateAdminRecord,
  verifyCompany,
} from '../api/crud'
import { downloadBlob } from '../../../lib/download-blob'
import {
  Button,
  ConfirmDialog,
  DataToolbar,
  EmptyState,
  ErrorState,
  FileUpload,
  Input,
  LoadingState,
  Modal,
  PageHeader,
  Panel,
  Pagination,
  Select,
  Table,
  useToast,
} from '../../../components/ui'
import { DocumentTitle } from '../../../routes/pages'
import { useTableUrlState } from '../../shared/hooks/useTableUrlState'

type Domain = 'companies' | 'document-types' | 'calendars' | 'holidays'
type Row = Record<string, unknown>
type Field = { key: string; label: string; type?: string }

const configs: Record<Domain, { title: string; endpoint: string; listEndpoint?: string; fields: Field[] }> = {
  companies: {
    title: 'Firmalar',
    endpoint: '/companies',
    listEndpoint: '/admin/companies',
    fields: [
      { key: 'name', label: 'Firma adı' },
      { key: 'taxNumber', label: 'Vergi numarası' },
      { key: 'sgkNumber', label: 'SGK numarası (İsteğe bağlı)' },
      { key: 'iban', label: 'IBAN' },
      { key: 'city', label: 'Şehir' },
      { key: 'industry', label: 'Sektör' },
      { key: 'address', label: 'Adres' },
      { key: 'website', label: 'Web sitesi' },
      { key: 'contactPerson', label: 'İrtibat kişisi' },
      { key: 'contactEmail', label: 'İrtibat e-postası' },
      { key: 'contactPhone', label: 'İrtibat telefonu' },
    ],
  },
  'document-types': {
    title: 'Belge türleri',
    endpoint: '/document-types',
    fields: [
      { key: 'name', label: 'Belge adı' },
      { key: 'description', label: 'Açıklama' },
      { key: 'source', label: 'Kaynak' },
      { key: 'allowedFileTypes', label: 'Dosya türleri' },
      { key: 'maxFileSize', label: 'Maksimum boyut', type: 'number' },
      { key: 'isRequired', label: 'Zorunlu', type: 'checkbox' },
    ],
  },
  calendars: {
    title: 'Akademik takvimler',
    endpoint: '/calendars',
    fields: [
      { key: 'termName', label: 'Dönem' },
      { key: 'applicationStart', label: 'Başvuru başlangıcı', type: 'date' },
      { key: 'applicationEnd', label: 'Başvuru bitişi', type: 'date' },
      { key: 'internshipStart', label: 'Staj başlangıcı', type: 'date' },
      { key: 'internshipEnd', label: 'Staj bitişi', type: 'date' },
    ],
  },
  holidays: {
    title: 'Tatiller',
    endpoint: '/holidays',
    fields: [
      { key: 'holidayDate', label: 'Tarih', type: 'date' },
      { key: 'name', label: 'Açıklama' },
    ],
  },
}

export const adminCrudConfigs = configs

export function AdminCrudPage({ domain }: { domain: Domain }) {
  const config = configs[domain]
  const [params] = useSearchParams()
  const table = useTableUrlState()
  const client = useQueryClient()
  const { addToast } = useToast()

  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<Row | null>(null)
  const [form, setForm] = useState<Row>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [importModal, setImportModal] = useState(false)
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importError, setImportError] = useState('')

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
    queryFn: async () =>
      unwrapPaginatedResult(
        (
          await api.get<Row[] | { items: Row[]; total: number; page: number; pageSize: number }>(endpoint, {
            params: {
              search: table.search || undefined,
              city: table.filters.city || undefined,
              industry: table.filters.industry || undefined,
              isVerified: table.filters.isVerified || undefined,
              termActive: termActive || undefined,
              page: table.page,
              pageSize: table.pageSize,
              sortBy: table.sort || undefined,
              sortDir: table.sortDir,
            },
          })
        ).data,
      ),
  })

  const rows = query.data?.items ?? []
  const totalPages = Math.max(1, Math.ceil((query.data?.total ?? 0) / table.pageSize))
  const cities = useMemo(
    () => [...new Set(rows.map((row) => String(row.city ?? '')).filter(Boolean))].sort(),
    [rows],
  )
  const industries = useMemo(
    () => [...new Set(rows.map((row) => String(row.industry ?? '')).filter(Boolean))].sort(),
    [rows],
  )

  const required =
    domain === 'companies'
      ? ['name', 'taxNumber']
      : domain === 'document-types'
      ? ['name', 'source']
      : domain === 'calendars'
      ? ['termName', 'applicationStart', 'applicationEnd', 'internshipStart', 'internshipEnd']
      : ['holidayDate', 'name']

  const validate = () => {
    const next = Object.fromEntries(
      required
        .filter((key) => !String(form[key] ?? '').trim())
        .map((key) => [key, 'Bu alan zorunludur']),
    ) as Record<string, string>
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const save = useMutation({
    mutationFn: async () => {
      setFormError(null)
      if (!validate()) {
        throw new Error('Lütfen zorunlu alanları kontrol ediniz.')
      }
      const cleaned = Object.fromEntries(
        Object.entries(form).filter(([, v]) => !(typeof v === 'string' && !v.trim())),
      )
      const payload =
        domain === 'document-types'
          ? {
              ...cleaned,
              allowedFileTypes:
                typeof cleaned.allowedFileTypes === 'string'
                  ? String(cleaned.allowedFileTypes)
                      .split(',')
                      .map((item) => item.trim())
                      .filter(Boolean)
                  : cleaned.allowedFileTypes,
              maxFileSize: cleaned.maxFileSize ? Number(cleaned.maxFileSize) : undefined,
            }
          : cleaned

      return editing
        ? updateAdminRecord(config.endpoint, String(editing.id), payload)
        : createAdminRecord(config.endpoint, payload)
    },
    onSuccess: async () => {
      setModal(false)
      setEditing(null)
      setFormError(null)
      addToast({ variant: 'success', title: 'Başarılı', message: 'Kayıt başarıyla kaydedildi.' })
      await client.invalidateQueries({ queryKey: [domain] })
    },
    onError: (err) => {
      const msg = normalizeApiError(err).message
      setFormError(msg)
      addToast({ variant: 'error', title: 'Kaydetme Hatası', message: msg })
    },
  })

  const deactivate = useMutation({
    mutationFn: deactivateCompany,
    onSuccess: async () => {
      setDeleting(null)
      addToast({ variant: 'success', title: 'Başarılı', message: 'Firma pasifleştirildi.' })
      await client.invalidateQueries({ queryKey: [domain] })
    },
    onError: (err) => {
      addToast({ variant: 'error', title: 'İşlem Başarısız', message: normalizeApiError(err).message })
    },
  })

  const activate = useMutation({
    mutationFn: activateCompany,
    onSuccess: async () => {
      setDeleting(null)
      addToast({ variant: 'success', title: 'Başarılı', message: 'Firma aktifleştirildi.' })
      await client.invalidateQueries({ queryKey: [domain] })
    },
    onError: (err) => {
      addToast({ variant: 'error', title: 'İşlem Başarısız', message: normalizeApiError(err).message })
    },
  })

  const verify = useMutation({
    mutationFn: verifyCompany,
    onSuccess: async () => {
      setDeleting(null)
      addToast({ variant: 'success', title: 'Başarılı', message: 'Firma doğrulandı.' })
      await client.invalidateQueries({ queryKey: [domain] })
    },
    onError: (err) => {
      addToast({ variant: 'error', title: 'İşlem Başarısız', message: normalizeApiError(err).message })
    },
  })

  const importCompanies = useMutation({
    mutationFn: async () => {
      if (!importFile) throw new Error('CSV dosyası seçin')
      const data = new FormData()
      data.append('file', importFile)
      return importCompanyCsv(data)
    },
    onSuccess: async () => {
      setImportModal(false)
      setImportFile(null)
      addToast({ variant: 'success', title: 'Başarılı', message: 'CSV içe aktarma tamamlandı.' })
      await client.invalidateQueries({ queryKey: [domain] })
    },
    onError: (err) => {
      const msg = normalizeApiError(err).message
      setImportError(msg)
      addToast({ variant: 'error', title: 'Hata', message: msg })
    },
  })

  const open = (row?: Row) => {
    setEditing(row ?? null)
    setForm(Object.fromEntries(config.fields.map((field) => [field.key, row?.[field.key] ?? ''])))
    setErrors({})
    setFormError(null)
    setModal(true)
  }

  const displayColumns =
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
            render: (row: Row) => (row.isVerified ? '✓' : '—'),
          },
          {
            key: 'actions',
            header: 'İşlemler',
            render: (row: Row) => (
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => open(row)}>
                  Düzenle
                </Button>
                {!row.isVerified ? (
                  <Button
                    variant="outline"
                    loading={verify.isPending}
                    onClick={() => setDeleting(`verify:${String(row.id)}`)}
                  >
                    Doğrula
                  </Button>
                ) : null}
                {row.isActive === false ? (
                  <Button
                    variant="success"
                    loading={activate.isPending}
                    onClick={() => setDeleting(`activate:${String(row.id)}`)}
                  >
                    Aktifleştir
                  </Button>
                ) : (
                  <Button
                    variant="danger"
                    loading={deactivate.isPending}
                    onClick={() => setDeleting(`deactivate:${String(row.id)}`)}
                  >
                    Pasifleştir
                  </Button>
                )}
              </div>
            ),
          },
        ]
      : [
          ...config.fields
            .filter((field) => field.type !== 'checkbox')
            .map((field) => ({
              key: field.key,
              header: field.label,
              render: (row: Row) => String(row[field.key] ?? '—') || '—',
            })),
          {
            key: 'actions',
            header: 'İşlemler',
            render: (row: Row) => (
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => open(row)}>
                  Düzenle
                </Button>
                <Button variant="danger" onClick={() => setDeleting(`delete:${String(row.id)}`)}>
                  Sil
                </Button>
              </div>
            ),
          },
        ]

  const chooseCsv = (files: File[]) => {
    const file = files[0]
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setImportFile(null)
      setImportError('Sadece CSV dosyaları kabul edilir.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setImportFile(null)
      setImportError('CSV dosyası 5 MB sınırını aşamaz.')
      return
    }
    setImportFile(file)
    setImportError('')
  }

  const confirm = () => {
    if (!deleting) return
    const [action, id] = deleting.split(':')
    if (action === 'verify') void verify.mutateAsync(id)
    else if (action === 'deactivate') void deactivate.mutateAsync(id)
    else if (action === 'activate') void activate.mutateAsync(id)
    else setDeleting(null)
  }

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
            <Button onClick={() => open()}>Yeni kayıt ekle</Button>
            {domain === 'companies' ? (
              <Button variant="secondary" onClick={() => setImportModal(true)}>
                CSV İçe Aktar
              </Button>
            ) : null}
          </div>
        }
      />
      <Panel>
        <DataToolbar
          search={{
            value: table.search,
            onChange: (value) => table.update({ search: value, page: 1 }),
            placeholder: 'Kayıtlarda ara',
          }}
          filters={
            domain === 'companies' ? (
              <div className="flex gap-2">
                <Select
                  label="Şehir"
                  value={String(table.filters.city ?? '')}
                  onChange={(event) => table.update({ filters: { city: event.target.value }, page: 1 })}
                  options={[{ value: '', label: 'Tüm şehirler' }, ...cities.map((city) => ({ value: city, label: city }))]}
                />
                <Select
                  label="Sektör"
                  value={String(table.filters.industry ?? '')}
                  onChange={(event) => table.update({ filters: { industry: event.target.value }, page: 1 })}
                  options={[{ value: '', label: 'Tüm sektörler' }, ...industries.map((industry) => ({ value: industry, label: industry }))]}
                />
                <Select
                  label="Doğrulama"
                  value={String(table.filters.isVerified ?? '')}
                  onChange={(event) => table.update({ filters: { isVerified: event.target.value }, page: 1 })}
                  options={[
                    { value: '', label: 'Tümü' },
                    { value: 'true', label: 'Doğrulanmış' },
                    { value: 'false', label: 'Doğrulanmamış' },
                  ]}
                />
              </div>
            ) : null
          }
        />
        {query.isLoading ? (
          <LoadingState label="Kayıtlar yükleniyor" />
        ) : query.isError ? (
          <ErrorState title="Kayıtlar alınamadı" message="Tekrar deneyin." onRetry={() => void query.refetch()} />
        ) : rows.length === 0 ? (
          <EmptyState title="Kayıt bulunamadı" message="Yeni kayıt eklemek için üstteki düğmeyi kullanın." />
        ) : (
          <>
            <Table caption={config.title} columns={displayColumns} data={rows} rowKey={(row) => String(row.id)} />
            <Pagination
              className="mt-4 justify-end"
              page={Math.min(table.page, totalPages)}
              totalPages={totalPages}
              onPageChange={(page) => table.update({ page })}
            />
          </>
        )}
      </Panel>

      <Modal open={modal} title={editing ? 'Kaydı düzenle' : 'Yeni kayıt'} onClose={() => setModal(false)}>
        <div className="grid gap-3 sm:grid-cols-2">
          {config.fields.map((field) =>
            field.type === 'checkbox' ? (
              <label key={field.key} className="flex items-center gap-2 text-sm sm:col-span-2">
                <input
                  type="checkbox"
                  checked={Boolean(form[field.key])}
                  onChange={(event) => setForm({ ...form, [field.key]: event.target.checked })}
                />
                {field.label}
              </label>
            ) : (
              <Input
                key={field.key}
                label={field.label}
                type={field.type}
                error={errors[field.key]}
                value={String(form[field.key] ?? '')}
                onChange={(event) => {
                  setForm({ ...form, [field.key]: event.target.value })
                  setErrors({ ...errors, [field.key]: '' })
                }}
              />
            ),
          )}
          {formError && (
            <div id="form-error-msg" className="sm:col-span-2 rounded-lg bg-red-50 p-3 text-xs text-red-700 font-medium whitespace-pre-line">
              {formError}
            </div>
          )}
        </div>
        <Button
          className="mt-4"
          loading={save.isPending}
          disabled={save.isPending}
          onClick={() => void save.mutateAsync()}
        >
          Kaydet
        </Button>
      </Modal>

      <Modal open={importModal} title="Firma CSV İçe Aktar" onClose={() => setImportModal(false)}>
        <button
          type="button"
          className="mb-3 text-sm font-semibold text-navy underline cursor-pointer"
          onClick={() =>
            void api
              .get<Blob>('/companies/template-csv', { responseType: 'blob' })
              .then((response) => downloadBlob(response.data, 'firma_sablonu.csv'))
          }
        >
          Şablonu İndir
        </button>
        <FileUpload
          label="CSV dosyası"
          hint="CSV dosyası seçin (maks. 5 MB)"
          accept=".csv,text/csv"
          onFilesSelected={chooseCsv}
          error={importError}
        />
        {importFile ? <p className="mt-2 text-xs text-gray-600">{importFile.name}</p> : null}
        <Button
          className="mt-4"
          loading={importCompanies.isPending}
          disabled={!importFile || importCompanies.isPending}
          onClick={() => void importCompanies.mutateAsync()}
        >
          İçe aktar
        </Button>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={
          deleting?.startsWith('verify:')
            ? 'Firma doğrulama'
            : deleting?.startsWith('deactivate:')
            ? 'Firma pasifleştir'
            : deleting?.startsWith('activate:')
            ? 'Firma aktifleştir'
            : 'Kaydı sil'
        }
        description={
          deleting?.startsWith('verify:')
            ? 'Firma doğrulanacak.'
            : deleting?.startsWith('deactivate:')
            ? 'Firma pasifleştirilecek ve öğrenciler staj başvurularında bu firmayı seçemeyecek.'
            : deleting?.startsWith('activate:')
            ? 'Firma aktifleştirilecek ve öğrenciler bu firmayı seçebilecek.'
            : 'Bu kayıt silinecek.'
        }
        confirmLabel={
          deleting?.startsWith('verify:')
            ? 'Doğrula'
            : deleting?.startsWith('deactivate:')
            ? 'Pasifleştir'
            : deleting?.startsWith('activate:')
            ? 'Aktifleştir'
            : 'Sil'
        }
        variant={deleting?.startsWith('activate:') ? 'secondary' : 'danger'}
        loading={verify.isPending || deactivate.isPending || activate.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={confirm}
      />
    </>
  )
}
