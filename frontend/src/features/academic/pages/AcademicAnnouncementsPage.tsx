import { useState } from 'react'
import {
  Button,
  ConfirmDialog,
  DataToolbar,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  Panel,
  Select,
  Table,
  Badge,
} from '../../../components/ui'
import { DocumentTitle } from '../../../routes/pages'
import { useAuth } from '../../auth/auth-context'
import { matchesAnnouncementSearch } from '../../announcement/model/announcement-search'
import {
  useAdminAnnouncements,
  useCreateAnnouncement,
  useDeleteAnnouncement,
  useUpdateAnnouncement,
} from '../../announcement/hooks'
import type { Announcement } from '../../announcement/api/announcement.api'
import { AcademicAnnouncementFormModal } from '../components/AcademicAnnouncementFormModal'

export function AcademicAnnouncementsPage() {
  const auth = useAuth()
  const list = useAdminAnnouncements()
  const create = useCreateAnnouncement()
  const update = useUpdateAnnouncement()
  const remove = useDeleteAnnouncement()

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Announcement | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [active, setActive] = useState('true')
  const [search, setSearch] = useState('')
  const [errors, setErrors] = useState<{ title?: string; content?: string }>({})

  const open = (item?: Announcement) => {
    setModalOpen(true)
    setEditing(item ?? null)
    setTitle(item?.title ?? '')
    setContent(item?.content ?? '')
    setActive(item?.isActive === false ? 'false' : 'true')
    setErrors({})
  }

  const source = Array.isArray(list.data)
    ? list.data
    : ((list.data as unknown as { items?: Announcement[] } | undefined)?.items ?? [])

  // Filter for own department and search query
  const items = source.filter((item) => {
    const matchesSearch = matchesAnnouncementSearch(item, search)
    const matchesStatus = active === '' || String(item.isActive !== false) === active
    // Academic sees their department's announcements
    const matchesDept = !item.departmentId || item.departmentId === auth.user?.departmentId
    return matchesSearch && matchesStatus && matchesDept
  })

  const save = async () => {
    const next = {
      title: title.trim() ? undefined : 'Başlık alanı zorunludur',
      content: content.trim() ? undefined : 'İçerik alanı zorunludur',
    }
    setErrors(next)
    if (next.title || next.content) return

    const payload = {
      title: title.trim(),
      content: content.trim(),
      targetRoles: ['STUDENT', 'ACADEMIC', 'ADMINISTRATIVE'],
      departmentId: auth.user?.departmentId ?? null,
      expiresAt: null,
      isActive: active === 'true',
    }

    if (editing) {
      await update.mutateAsync({ id: editing.id, payload })
    } else {
      await create.mutateAsync(payload)
    }
    setEditing(null)
    setModalOpen(false)
  }

  const valid = Boolean(title.trim() && content.trim())

  const columns = [
    {
      key: 'title',
      header: 'BAŞLIK',
      render: (item: Announcement) => (
        <div>
          <p className="font-semibold text-gray-900">{item.title}</p>
          <p className="text-xs text-gray-500 line-clamp-1">{item.content}</p>
        </div>
      ),
    },
    {
      key: 'createdAt',
      header: 'YAYIN TARİHİ',
      render: (item: Announcement) => (
        <span className="text-xs text-gray-600 tabular-nums">
          {item.createdAt ? new Date(item.createdAt).toLocaleDateString('tr-TR') : '—'}
        </span>
      ),
    },
    {
      key: 'isActive',
      header: 'DURUM',
      render: (item: Announcement) => (
        <Badge variant={item.isActive !== false ? 'success' : 'neutral'}>
          {item.isActive !== false ? 'Yayında' : 'Taslak'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'İŞLEMLER',
      render: (item: Announcement) => (
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => open(item)}>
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
      <DocumentTitle title="Bölüm Staj Duyuruları" />
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <PageHeader
            title="Bölüm Staj Duyuruları"
            description="Bölüm öğrencilerine staj süreçleri, evrak teslim tarihleri ve kurallar hakkında duyurular yayınlayın."
            backHref="/academic/dashboard"
            backLabel="Çalışma alanına dön"
          />
          <Button
            variant="primary"
            onClick={() => open()}
            className="shrink-0"
          >
            Yeni Duyuru Ekle
          </Button>
        </div>

        <Panel>
          <DataToolbar
            search={{
              value: search,
              onChange: setSearch,
              placeholder: 'Başlık veya içerik ara…',
            }}
            filters={
              <Select
                label="Durum"
                value={active}
                onChange={(e) => setActive(e.target.value)}
                options={[
                  { value: '', label: 'Tümü' },
                  { value: 'true', label: 'Yayında' },
                  { value: 'false', label: 'Taslak' },
                ]}
              />
            }
          />

          {list.isLoading ? (
            <LoadingState label="Duyurular yükleniyor…" />
          ) : list.isError ? (
            <ErrorState
              title="Duyurular alınamadı"
              message="Duyuru listesi yüklenirken bir hata meydana geldi."
              onRetry={() => void list.refetch()}
            />
          ) : items.length === 0 ? (
            <EmptyState
              title="Duyuru bulunamadı"
              message="Yeni duyuru eklemek için sağ üstteki butonu kullanabilirsiniz."
            />
          ) : (
            <div className="mt-4 space-y-4">
              <Table columns={columns} data={items} />
            </div>
          )}
        </Panel>
      </div>

      <AcademicAnnouncementFormModal
        open={modalOpen}
        isEditing={Boolean(editing)}
        title={title}
        content={content}
        active={active}
        errors={errors}
        isSaving={create.isPending || update.isPending}
        valid={valid}
        onTitleChange={(value) => {
          setTitle(value)
          setErrors({ ...errors, title: undefined })
        }}
        onContentChange={(value) => {
          setContent(value)
          setErrors({ ...errors, content: undefined })
        }}
        onActiveChange={setActive}
        onClose={() => {
          setModalOpen(false)
          setEditing(null)
          setErrors({})
        }}
        onSave={() => void save()}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Duyuruyu Sil"
        description="Bu duyuruyu silmek istediğinize emin misiniz? Bu işlem geri alınamaz."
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
