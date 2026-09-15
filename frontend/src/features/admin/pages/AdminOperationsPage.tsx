import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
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
import { api, normalizeApiError, unwrapPaginated, unwrapPaginatedResult } from '../../../lib/api'
import { downloadBlob } from '../../../lib/download-blob'
import { useTableUrlState } from '../../shared/hooks/useTableUrlState'
import { useAuth } from '../../auth/auth-context'
import { DocumentTitle } from '../../../routes/pages'
import { DepartmentSelect } from '../../departments/components/DepartmentSelect'
import ktunData from '../../../data/ktun-departments.json'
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
    queryFn: async () =>
      unwrapPaginatedResult(
        (
          await api.get<Row[] | { items: Row[]; total: number; page: number; pageSize: number }>(`/${mode}`, {
            params: {
              search: table.search || undefined,
              role: table.filters.role || undefined,
              departmentId: table.filters.departmentId || undefined,
              page: table.page,
              pageSize: table.pageSize,
              sortBy: table.sort || undefined,
              sortDir: table.sortDir,
            },
          })
        ).data,
      ),
  })

  const departments = useQuery({
    queryKey: ['departments', 'options'],
    queryFn: async () => unwrapPaginated((await api.get<Row[]>('/departments', { params: { page: 1, pageSize: 100 } })).data),
    enabled: isUsers,
  })

  const role = String(form.role ?? 'STUDENT')
  const requiredFields = isUsers
    ? ['firstName', 'lastName', 'email', ...(role !== 'ADMIN' ? ['departmentId'] : []), ...(role === 'STUDENT' ? ['studentNumber'] : []), ...(role === 'STUDENT' && modal === 'create' ? ['tcKimlik'] : [])]
    : ['name', 'facultyName']

  const validate = () => {
    const next = Object.fromEntries(
      requiredFields.filter((key) => !String(form[key] ?? '').trim()).map((key) => [key, 'Bu alan zorunludur']),
    ) as Record<string, string>

    if (isUsers && form.tcKimlik) {
      const tc = String(form.tcKimlik).trim()
      if (!/^[1-9]\d{10}$/.test(tc)) {
        next.tcKimlik = 'Geçersiz T.C. Kimlik No (11 haneli olmalıdır)'
      } else {
        const digits = tc.split('').map(Number)
        const oddSum = digits[0] + digits[2] + digits[4] + digits[6] + digits[8]
        const evenSum = digits[1] + digits[3] + digits[5] + digits[7]
        const d10 = (((oddSum * 7) - evenSum) % 10 + 10) % 10
        const sum10 = digits.slice(0, 10).reduce((a, b) => a + b, 0)
        if (digits[9] !== d10 || digits[10] !== (sum10 % 10)) {
          next.tcKimlik = 'Geçersiz T.C. Kimlik Numarası (Algoritma doğrulaması başarısız)'
        }
      }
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
        return api.patch(`/${mode}/${String(editing?.id)}`, payload);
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
      return api.post(`/${mode}`, payload)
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
    mutationFn: async (id: string) => {
      return api.delete(`/departments/${id}`)
    },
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
      return api.post('/users/import', data)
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
    const response = await api.get('/users/template-csv', { responseType: 'blob' })
    downloadBlob(response.data, 'kullanici_sablonu.csv')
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
        const response = await api.get<Row>(`/users/${String(row.id)}`)
        setForm((current) => ({ ...current, ...response.data, tcKimlik: response.data.tcKimlik ?? '' }))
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
      await api.patch(`/users/${String(row.id)}`, { isActive: nextActive })
      addToast({ variant: 'success', title: nextActive ? 'Kullanıcı aktifleştirildi' : 'Kullanıcı pasife alındı' })
      await client.invalidateQueries({ queryKey: ['users'] })
    } catch (err) {
      addToast({ variant: 'error', title: 'Durum güncellenemedi', message: normalizeApiError(err).message })
    }
  }

  // Cascading faculty and department options for department create/edit modal (M11)
  const availableDepartments =
    ktunData.find((item) => item.faculty === form.facultyName)?.departments ?? []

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

      <Modal
        open={modal === 'create' || modal === 'edit'}
        title={modal === 'edit' ? 'Kaydı düzenle' : isUsers ? 'Yeni Kullanıcı Ekle' : 'Yeni Bölüm Ekle'}
        onClose={() => setModal(null)}
      >
        <div className="grid gap-3">
          {isUsers ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input label="Ad" value={String(form.firstName ?? '')} error={fieldErrors.firstName} onChange={(e) => setField('firstName', e.target.value)} />
                <Input label="Soyad" value={String(form.lastName ?? '')} error={fieldErrors.lastName} onChange={(e) => setField('lastName', e.target.value)} />
              </div>
              <Input label="E-posta" type="email" value={String(form.email ?? '')} error={fieldErrors.email} onChange={(e) => setField('email', e.target.value)} />
              <Select label="Rol" value={role} onChange={(e) => setField('role', e.target.value)} options={roles} />
              {role !== 'ADMIN' ? (
                <DepartmentSelect
                  value={String(form.departmentId ?? '')}
                  onChange={(value) => setField('departmentId', value)}
                  placeholder="Bölüm seçin"
                  required
                  error={fieldErrors.departmentId}
                />
              ) : null}
              {role === 'STUDENT' ? (
                <>
                  <Input label="Öğrenci numarası" value={String(form.studentNumber ?? '')} error={fieldErrors.studentNumber} onChange={(e) => setField('studentNumber', e.target.value)} />
                  <Input label="T.C. Kimlik Numarası" maxLength={11} value={String(form.tcKimlik ?? '')} error={fieldErrors.tcKimlik} onChange={modal === 'edit' ? undefined : (e) => setField('tcKimlik', e.target.value)} disabled={modal === 'edit'} helperText={modal === 'edit' ? 'TC Kimlik numarası değiştirilemez' : undefined} placeholder="11 haneli T.C. Kimlik No" />
                </>
              ) : (
                <Input label="T.C. Kimlik Numarası (İsteğe bağlı)" maxLength={11} value={String(form.tcKimlik ?? '')} error={fieldErrors.tcKimlik} onChange={modal === 'edit' ? undefined : (e) => setField('tcKimlik', e.target.value)} disabled={modal === 'edit'} helperText={modal === 'edit' ? 'TC Kimlik numarası değiştirilemez' : undefined} placeholder="11 haneli T.C. Kimlik No" />
              )}
              {modal === 'edit' ? (
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.isActive !== false && String(editing?.id) !== String(auth.user?.id)}
                    disabled={String(editing?.id) === String(auth.user?.id)}
                    onChange={(e) => setField('isActive', e.target.checked)}
                  />
                  Aktif kullanıcı
                </label>
              ) : null}
            </>
          ) : (
            <>
              <Select
                label="Fakülte Seçiniz"
                value={String(form.facultyName ?? '')}
                onChange={(e) => {
                  setField('facultyName', e.target.value)
                  setField('name', '')
                }}
                options={[
                  { value: '', label: 'Fakülte seçin...' },
                  ...ktunData.map((k) => ({ value: k.faculty, label: k.faculty })),
                ]}
                error={fieldErrors.facultyName}
              />
              {availableDepartments.length > 0 ? (
                <Select
                  label="Bölüm Seçiniz"
                  value={String(form.name ?? '')}
                  onChange={(e) => setField('name', e.target.value)}
                  options={[
                    { value: '', label: 'Bölüm seçin...' },
                    ...availableDepartments.map((d) => ({ value: d, label: d })),
                  ]}
                  error={fieldErrors.name}
                />
              ) : (
                <Input
                  label="Bölüm adı"
                  value={String(form.name ?? '')}
                  error={fieldErrors.name}
                  onChange={(e) => setField('name', e.target.value)}
                  placeholder="Bölüm adını yazınız"
                />
              )}
              <div className="grid grid-cols-2 gap-3 mt-2">
                <Input
                  label="Asgari Staj Günü"
                  type="number"
                  value={String(form.minInternshipDays ?? 20)}
                  onChange={(e) => setField('minInternshipDays', Number(e.target.value))}
                />
                <Input
                  label="Azami Staj Günü"
                  type="number"
                  value={String(form.maxInternshipDays ?? 60)}
                  onChange={(e) => setField('maxInternshipDays', Number(e.target.value))}
                />
              </div>
            </>
          )}
          {error ? (
            <p id="form-error-msg" className="text-sm text-red-700 bg-red-50 p-2 rounded whitespace-pre-line" role="alert">
              {error}
            </p>
          ) : null}
          <Button loading={save.isPending} disabled={!formValid || save.isPending} onClick={() => void save.mutateAsync()}>
            Kaydet
          </Button>
        </div>
      </Modal>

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
