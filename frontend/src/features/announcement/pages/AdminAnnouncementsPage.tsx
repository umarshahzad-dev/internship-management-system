import { useState } from 'react'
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
  Table,
  Textarea,
} from '../../../components/ui'
import { DocumentTitle } from '../../../routes/pages'
import { useAuth } from '../../auth'
import { useDepartments } from '../../departments'
import { matchesAnnouncementSearch } from '../model/announcement-search'
import {
  useAdminAnnouncements,
  useAnnouncementForm,
  useCreateAnnouncement,
  useDeleteAnnouncement,
  useUpdateAnnouncement,
} from '../hooks'
import type { Announcement } from '../api/announcement.api'

export function AdminAnnouncementsPage() {
  const auth = useAuth()
  const list = useAdminAnnouncements()
  const create = useCreateAnnouncement()
  const update = useUpdateAnnouncement()
  const remove = useDeleteAnnouncement()
  const { data: departments = [] } = useDepartments()
  const [deleting, setDeleting] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const form = useAnnouncementForm({
    user: auth.user,
    createAnnouncement: create.mutateAsync,
    updateAnnouncement: update.mutateAsync,
  })

  const source = Array.isArray(list.data)
    ? list.data
    : ((list.data as unknown as { items?: Announcement[] } | undefined)?.items ?? [])
  const items = source.filter(
    (item) =>
      matchesAnnouncementSearch(item, search) &&
      (form.active === '' || String(item.isActive !== false) === form.active),
  )
  const columns = [
    { key: 'title', header: 'Başlık' },
    {
      key: 'scope',
      header: 'Kapsam',
      render: (item: Announcement) =>
        item.departmentId
          ? departments.find((department) => department.id === item.departmentId)?.name ?? 'Bölüm'
          : 'Tüm Üniversite',
    },
    {
      key: 'createdAt',
      header: 'Yayın Tarihi',
      render: (item: Announcement) =>
        item.createdAt ? new Date(item.createdAt).toLocaleDateString('tr-TR') : '—',
    },
    {
      key: 'isActive',
      header: 'Durum',
      render: (item: Announcement) => (item.isActive === false ? 'Taslak' : 'Aktif'),
    },
    {
      key: 'actions',
      header: 'İşlemler',
      render: (item: Announcement) => (
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => form.open(item)}>
            Düzenle
          </Button>
          <Button variant="danger" onClick={() => setDeleting(item.id)}>
            Sil
          </Button>
        </div>
      ),
    },
  ]

  return (
    <>
      <DocumentTitle title="Duyurular" />
      <PageHeader
        title="Duyurular"
        description="Kurum duyurularını modal formlarla yayınlayın."
        backHref="/dashboard"
        backLabel="Panele dön"
        actions={<Button onClick={() => form.open()}>Yeni Duyuru Ekle</Button>}
      />

      <Panel>
        <DataToolbar
          search={{
            value: search,
            onChange: setSearch,
            placeholder: 'Başlık veya içerik ara',
          }}
          filters={
            <Select
              label="Durum"
              value={form.active}
              onChange={(event) => form.setActive(event.target.value)}
              options={[
                { value: '', label: 'Tümü' },
                { value: 'true', label: 'Aktif' },
                { value: 'false', label: 'Taslak' },
              ]}
            />
          }
        />
        {list.isLoading ? (
          <LoadingState label="Duyurular yükleniyor" />
        ) : list.isError ? (
          <ErrorState
            title="Duyurular alınamadı"
            message="Liste yüklenemedi."
            onRetry={() => void list.refetch()}
          />
        ) : items.length === 0 ? (
          <EmptyState
            title="Kayıt bulunamadı"
            message="Yeni duyuru eklemek için sağ üstteki düğmeyi kullanın."
          />
        ) : (
          <Table
            caption="Duyurular"
            columns={columns}
            data={items}
            rowKey={(item) => item.id}
          />
        )}
      </Panel>

      <Modal
        open={form.modalOpen}
        title={form.editing ? 'Duyuruyu düzenle' : 'Yeni duyuru'}
        onClose={form.close}
      >
        <div className="grid gap-3">
          <Input
            label="Başlık"
            value={form.title}
            error={form.errors.title}
            onChange={(event) => form.setTitle(event.target.value)}
          />
          <Textarea
            label="İçerik"
            value={form.content}
            error={form.errors.content}
            onChange={(event) => form.setContent(event.target.value)}
          />
          {auth.user?.role !== 'ACADEMIC' ? (
            <Select
              label="Kapsam"
              value={form.scopeDepartmentId}
              onChange={(event) => form.setScopeDepartmentId(event.target.value)}
              options={[
                { value: '', label: 'Tüm Üniversite' },
                ...departments.map((department) => ({
                  value: department.id,
                  label: department.name,
                })),
              ]}
            />
          ) : null}
          <Select
            label="Durum"
            value={form.active}
            onChange={(event) => form.setActive(event.target.value)}
            options={[
              { value: 'true', label: 'Aktif' },
              { value: 'false', label: 'Taslak' },
            ]}
          />
          <Button
            loading={create.isPending || update.isPending}
            disabled={!form.valid || create.isPending || update.isPending}
            onClick={() => void form.save()}
          >
            Kaydet
          </Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Duyuruyu sil"
        description="Bu duyuru kalıcı olarak silinecek."
        confirmLabel="Sil"
        variant="danger"
        loading={remove.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() =>
          deleting ? void remove.mutateAsync(deleting).then(() => setDeleting(null)) : undefined
        }
      />
    </>
  )
}
