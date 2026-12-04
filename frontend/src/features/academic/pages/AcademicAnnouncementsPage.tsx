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
} from '../../../components/ui'
import { DocumentTitle } from '../../../components/ui'
import { useAuth } from '../../auth'
import {
  useAdminAnnouncements,
  useDeleteAnnouncement,
} from '../../announcement'
import { AcademicAnnouncementFormModal } from '../components/AcademicAnnouncementFormModal'
import { AcademicAnnouncementsTable } from '../components/AcademicAnnouncementsTable'
import { useAcademicAnnouncementForm } from '../hooks/useAcademicAnnouncementForm'
import { filterAcademicAnnouncements } from '../model/announcement-filters'

export function AcademicAnnouncementsPage() {
  const auth = useAuth()
  const list = useAdminAnnouncements()
  const remove = useDeleteAnnouncement()

  const [deleting, setDeleting] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('true')
  const form = useAcademicAnnouncementForm(auth.user?.departmentId)

  const source = list.data ?? []

  // Filter for own department and search query
  const items = filterAcademicAnnouncements(
    source,
    search,
    statusFilter,
    auth.user?.departmentId,
  )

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
            onClick={() => form.open()}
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
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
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
              <AcademicAnnouncementsTable
                items={items}
                onEdit={form.open}
                onDelete={setDeleting}
              />
            </div>
          )}
        </Panel>
      </div>

      <AcademicAnnouncementFormModal
        open={form.modalOpen}
        isEditing={Boolean(form.editing)}
        title={form.title}
        content={form.content}
        active={form.active}
        errors={form.errors}
        isSaving={form.isSaving}
        valid={form.valid}
        onTitleChange={form.changeTitle}
        onContentChange={form.changeContent}
        onActiveChange={form.setActive}
        onClose={form.close}
        onSave={() => void form.save()}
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
