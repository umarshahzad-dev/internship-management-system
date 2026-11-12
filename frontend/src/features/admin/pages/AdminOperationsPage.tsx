import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Button,
  ConfirmDialog,
  DataToolbar,
  EmptyState,
  ErrorState,
  FileUpload,
  LoadingState,
  Modal,
  PageHeader,
  Panel,
  Pagination,
  Select,
  Table,
  useToast,
} from '../../../components/ui'
import { normalizeApiError } from '../../../lib/api'
import { downloadBlob } from '../../../lib/download-blob'
import { useTableUrlState } from '../../shared/hooks/useTableUrlState'
import { useAuth } from '../../auth/auth-context'
import { DocumentTitle } from '../../../routes/pages'
import { DepartmentSelect } from '../../departments/components/DepartmentSelect'
import { AdminOperationFormModal } from '../components/AdminOperationFormModal'
import {
  createAdminOperation,
  deleteAdminDepartment,
  fetchAdminOperationDepartments,
  fetchAdminOperations,
  fetchAdminUser,
  fetchAdminUserCsvTemplate,
  importAdminUsers,
  updateAdminOperation,
  updateAdminUserActiveStatus,
} from '../api/operations'
import { getAdminOperationRequiredFields, validateTurkishIdentityNumber } from '../model/admin-operations-validation'
// KTUN faculty-department structure loaded from ktunData

type Row = Record<string, unknown>
const roles = [
  { value: 'ADMIN', label: 'Yönetici' },
  { value: 'ACADEMIC', label: 'Akademisyen' },
  { value: 'ADMINISTRATIVE', label: 'İdari Personel' },
  { value: 'STUDENT', label: 'Öğrenci' },
]
const blankUser = { email: '', role: 'STUDENT', firstName: '', lastName: '', studentNumber: '', departmentId: '', tcKimlik: '' }

export function AdminOperationsPage({ mode }: { mode: 'users' | 'departments' }) {
  const isUsers = mode === 'users'
  const table = useTableUrlState()
  const client = useQueryClient()
  const auth = useAuth()
  const { addToast } = useToast()

  const [modal, setModal] = useState<'create' | 'edit' | 'import' | null>(null)
  const [editing, setEditing] = useState<Row | null>(null)
  const [deletingDepartment, setDeletingDepartment] = useState<Row | null>(null)
  const [form, setForm] = useState<Row>(isUsers ? { ...blankUser } : { name: '', facultyName: '', minInternshipDays: 20, maxInternshipDays: 60 })
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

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

  const role = String(form.role ?? 'STUDENT')
  const requiredFields = getAdminOperationRequiredFields(mode, role, modal)

  const validate = () => {
    const next = Object.fromEntries(
      requiredFields.filter((key) => !String(form[key] ?? '').trim()).map((key) => [key, 'Bu alan zorunludur']),
    ) as Record<string, string>

    if (isUsers && form.tcKimlik) {
      const identityError = validateTurkishIdentityNumber(form.tcKimlik)
      if (identityError) next.tcKimlik = identityError
    }

    setFieldErrors(next)
    return Object.keys(next).length === 0
  }

  const formValid = requiredFields.every((key) => String(form[key] ?? '').trim().length > 0)

  const save = useMutation({
    mutationFn: async (): Promise<unknown> => {
      setError('')
      if (!validate()) throw new Error('Lütfen zorunlu alanları doldurun.')
      if (modal === "edit") {
        const payload = isUsers
          ? {
              firstName: String(form.firstName ?? "").trim() || undefined,
              lastName: String(form.lastName ?? "").trim() || undefined,
              role: form.role,
              isActive: form.isActive !== false,
              studentNumber: String(form.studentNumber ?? "").trim() || null,
              departmentId: form.departmentId
                ? String(form.departmentId)
                : null,
            }
          : {
              name: String(form.name ?? "").trim(),
              facultyName: String(form.facultyName ?? "").trim(),
              minInternshipDays: Number(form.minInternshipDays) || 20,
              maxInternshipDays: Number(form.maxInternshipDays) || 60,
            };
        return updateAdminOperation(mode, String(editing?.id), payload)
      }
      const payload = isUsers
        ? {
            ...form,
            departmentId: role === 'ADMIN' ? null : form.departmentId || undefined,
            studentNumber: role === 'STUDENT' ? form.studentNumber || undefined : undefined,
            tcKimlik: form.tcKimlik ? String(form.tcKimlik).trim() : undefined,
          }
        : {
            name: String(form.name ?? '').trim(),
            facultyName: String(form.facultyName ?? '').trim(),
            minInternshipDays: Number(form.minInternshipDays) || 20,
            maxInternshipDays: Number(form.maxInternshipDays) || 60,
          }
      return createAdminOperation(mode, payload)
    },
    onSuccess: async () => {
      setModal(null)
      setEditing(null)
      setError('')
      setFieldErrors({})
      addToast({ variant: 'success', title: 'Kayıt başarıyla kaydedildi' })
      await client.invalidateQueries({ queryKey: [mode] })
      if (!isUsers) await client.invalidateQueries({ queryKey: ['departments'] })
    },
    onError: (err) => {
      const msg = normalizeApiError(err).message
      setError(msg)
      addToast({ variant: 'error', title: 'İşlem Başarısız', message: msg })
    },
  })

  const deleteDepartment = useMutation({
    mutationFn: deleteAdminDepartment,
    onSuccess: async () => {
      setDeletingDepartment(null)
      addToast({ variant: 'success', title: 'Bölüm silindi', message: 'Bölüm başarıyla silindi.' })
      await client.invalidateQueries({ queryKey: ['departments'] })
    },
    onError: (err) => {
      const msg = normalizeApiError(err).message
      addToast({ variant: 'error', title: 'Bölüm Silinemedi', message: msg })
    },
  })

  const importUsers = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('CSV dosyası seçin')
      const data = new FormData()
      data.append('file', file)
      return importAdminUsers(data)
    },
    onSuccess: async () => {
      setModal(null)
      setFile(null)
      addToast({ variant: 'success', title: 'CSV içe aktarma tamamlandı' })
      await client.invalidateQueries({ queryKey: ['users'] })
    },
    onError: (err) => {
      const msg = normalizeApiError(err).message
      setError(msg)
      addToast({ variant: 'error', title: 'İçe aktarma hatası', message: msg })
    },
  })

  const downloadTemplate = async () => {
    const blob = await fetchAdminUserCsvTemplate()
    downloadBlob(blob, 'kullanici_sablonu.csv')
  }

  const selectCsv = (files: File[]) => {
    const next = files[0]
    if (!next) return
    if (!next.name.toLocaleLowerCase('tr-TR').endsWith('.csv') || next.size > 5 * 1024 * 1024) {
      setFile(null)
      setError(next.size > 5 * 1024 * 1024 ? 'CSV dosyası 5 MB sınırını aşamaz.' : 'Sadece CSV dosyaları kabul edilir.')
      return
    }
    setError('')
    setFile(next)
  }

  const rows = list.data?.items ?? []
  const totalPages = Math.max(1, Math.ceil((list.data?.total ?? rows.length) / table.pageSize))

  const openCreate = () => {
    setEditing(null)
    setForm(isUsers ? { ...blankUser } : { name: '', facultyName: '' })
    setError('')
    setFieldErrors({})
    setModal('create')
  }

  const openEdit = async (row: Row) => {
    setEditing(row)
    setForm(
      isUsers
        ? {
            email: row.email ?? '',
            role: row.role ?? 'STUDENT',
            firstName: row.firstName ?? '',
            lastName: row.lastName ?? '',
            studentNumber: row.studentNumber ?? '',
            tcKimlik: row.tcKimlik ?? '',
            departmentId: row.departmentId ?? '',
            isActive: row.isActive !== false,
          }
        : {
            name: row.name ?? '',
            facultyName: row.facultyName ?? '',
            minInternshipDays: row.minInternshipDays ?? 20,
            maxInternshipDays: row.maxInternshipDays ?? 60,
          },
    )
    setError('')
    setFieldErrors({})
    setModal('edit')
    if (isUsers && row.id) {
      try {
        const user = await fetchAdminUser(String(row.id))
        setForm((current) => ({ ...current, ...user, tcKimlik: user.tcKimlik ?? '' }))
      } catch {
        // Keep the list projection if the detail request is unavailable.
      }
    }
  }

  const setField = (key: string, value: unknown) => {
    setForm((current) => ({ ...current, [key]: value }))
    setFieldErrors((current) => {
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  const toggleActive = async (row: Row) => {
    if (String(row.id) === String(auth.user?.id)) return
    const nextActive = row.isActive === false
    try {
      await updateAdminUserActiveStatus(String(row.id), nextActive)
      addToast({ variant: 'success', title: nextActive ? 'Kullanıcı aktifleştirildi' : 'Kullanıcı pasife alındı' })
      await client.invalidateQueries({ queryKey: ['users'] })
    } catch (err) {
      addToast({ variant: 'error', title: 'Durum güncellenemedi', message: normalizeApiError(err).message })
    }
  }

  const columns = isUsers
    ? [
        {
          key: 'name',
          header: 'Ad Soyad',
          render: (r: Row) => `${String(r.firstName ?? '')} ${String(r.lastName ?? '')}`.trim() || '—',
        },
        { key: 'email', header: 'E-posta' },
        {
          key: 'role',
          header: 'Rol',
          render: (r: Row) => roles.find((x) => x.value === r.role)?.label ?? String(r.role ?? '—'),
        },
        {
          key: 'department',
          header: 'Bölüm',
          render: (r: Row) => String(r.role === 'ADMIN' ? '—' : departments.data?.find((d) => d.id === r.departmentId)?.name ?? '—'),
        },
        { key: 'isActive', header: 'Durum', render: (r: Row) => (r.isActive === false ? 'Pasif' : 'Aktif') },
        {
          key: 'actions',
          header: 'İşlemler',
          render: (r: Row) => (
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => openEdit(r)}>
                Düzenle
              </Button>
              {String(r.id) !== String(auth.user?.id) ? (
                <Button variant={r.isActive === false ? 'outline' : 'secondary'} onClick={() => void toggleActive(r)}>
                  {r.isActive === false ? 'Aktifleştir' : 'Pasife Al'}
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
          render: (r: Row) => (
            <span className="text-xs font-semibold px-2 py-1 bg-slate-100 rounded text-slate-700">
              {String(r.minInternshipDays ?? 20)} – {String(r.maxInternshipDays ?? 60)} gün
            </span>
          ),
        },
        {
          key: 'actions',
          header: 'İşlemler',
          render: (r: Row) => (
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => openEdit(r)}>
                Düzenle
              </Button>
              <Button variant="danger" onClick={() => setDeletingDepartment(r)}>
                Sil
              </Button>
            </div>
          ),
        },
      ]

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
              <Button onClick={openCreate}>{isUsers ? 'Yeni Kullanıcı Ekle' : 'Yeni Bölüm Ekle'}</Button>
              {isUsers ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setError('')
                    setModal('import')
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
            <Table caption={isUsers ? 'Kullanıcılar' : 'Bölümler'} columns={columns} data={rows} rowKey={(row, index) => String(row.id ?? index)} />
            <Pagination className="mt-4 justify-end" page={Math.min(table.page, totalPages)} totalPages={totalPages} onPageChange={(page) => table.update({ page })} />
          </>
        )}
      </Panel>

      <AdminOperationFormModal
        mode={mode}
        modal={modal === 'create' || modal === 'edit' ? modal : null}
        form={form}
        fieldErrors={fieldErrors}
        error={error}
        roles={roles}
        currentUserId={auth.user?.id}
        editingId={editing?.id == null ? undefined : String(editing.id)}
        formValid={formValid}
        isSaving={save.isPending}
        onFieldChange={setField}
        onClose={() => setModal(null)}
        onSave={() => void save.mutateAsync()}
      />

      <Modal
        open={modal === 'import'}
        title="CSV İçe Aktar"
        onClose={() => setModal(null)}
        description="Ad, Soyad, E-posta, Rol, Bölüm, Öğrenci Numarası sütunlarını kullanın."
      >
        <button type="button" className="mb-3 text-sm font-semibold text-navy underline cursor-pointer" onClick={() => void downloadTemplate()}>
          Şablonu İndir
        </button>
        <FileUpload label="CSV dosyası" hint="CSV dosyası seçin (maks. 5 MB)" accept=".csv,text/csv" onFilesSelected={selectCsv} />
        {file ? <p className="mt-2 text-xs text-gray-600">{file.name}</p> : null}
        {error ? <p className="mt-2 text-sm text-red-700">{error}</p> : null}
        <Button className="mt-4" loading={importUsers.isPending} disabled={!file} onClick={() => void importUsers.mutateAsync()}>
          İçe aktar
        </Button>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingDepartment)}
        title="Bölümü Sil"
        description={`"${String(deletingDepartment?.name ?? '')}" bölümünü silmek istediğinize emin misiniz? Bölüme atanmış kullanıcı veya staj varsa işlem engellenecektir.`}
        confirmLabel="Sil"
        variant="danger"
        loading={deleteDepartment.isPending}
        onCancel={() => setDeletingDepartment(null)}
        onConfirm={() => {
          if (deletingDepartment?.id) {
            void deleteDepartment.mutateAsync(String(deletingDepartment.id))
          }
        }}
      />
    </>
  )
}
