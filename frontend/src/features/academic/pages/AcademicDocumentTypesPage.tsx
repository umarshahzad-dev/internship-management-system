import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { AcademicDocumentTypeFormModal } from '../components/AcademicDocumentTypeFormModal'
import { AcademicDocumentTypesTable } from '../components/AcademicDocumentTypesTable'
import { DocumentTitle } from '../../../components/ui'
import { fetchDocumentTypes } from '../api'
import type { DocumentTypeItem } from '../api'
import {
  PageHeader,
  Panel,
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  ConfirmDialog,
} from '../../../components/ui'
import { useAcademicDocumentTypeActions } from '../hooks'

export function AcademicDocumentTypesPage() {
  // Fetch list
  const { data: documentTypes, isLoading, isError, refetch } = useQuery<DocumentTypeItem[]>({
    queryKey: ['academic', 'document-types'],
    queryFn: fetchDocumentTypes,
  })
  const actions = useAcademicDocumentTypeActions()

  return (
    <>
      <DocumentTitle title="Bölüm Belge Türleri" />
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <PageHeader
            title="Bölüm Staj Belge Türleri"
            description="Bölümünüz öğrencileri için başvuru aşamasında zorunlu veya isteğe bağlı tutulan resmi belge türlerini tanımlayın."
            backHref="/academic/dashboard"
            backLabel="Çalışma alanına dön"
          />
          <Button
            variant="primary"
            onClick={() => actions.handleOpenCreate(documentTypes)}
            className="flex items-center gap-1.5 shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Yeni Belge Türü Ekle</span>
          </Button>
        </div>

        <Panel>
          {isLoading ? (
            <LoadingState label="Belge türleri yükleniyor…" />
          ) : isError ? (
            <ErrorState
              title="Belge türleri alınamadı"
              message="Veriler yüklenirken bir hata meydana geldi."
              onRetry={() => void refetch()}
            />
          ) : documentTypes?.length === 0 ? (
            <EmptyState
              title="Tanımlı belge türü yok"
              message="Bölümünüze ait henüz bir staj belge türü tanımlanmamış."
            />
          ) : (
            <div className="mt-2 space-y-4">
              <AcademicDocumentTypesTable
                documentTypes={documentTypes ?? []}
                onEdit={actions.handleOpenEdit}
                onDelete={actions.setDeleteConfirmId}
              />
            </div>
          )}
        </Panel>
      </div>

      <AcademicDocumentTypeFormModal
        open={actions.modalOpen}
        editingItem={actions.editingItem}
        name={actions.name}
        setName={actions.setName}
        description={actions.description}
        setDescription={actions.setDescription}
        source={actions.source}
        setSource={actions.setSource}
        allowedFormatsStr={actions.allowedFormatsStr}
        setAllowedFormatsStr={actions.setAllowedFormatsStr}
        maxSizeMb={actions.maxSizeMb}
        setMaxSizeMb={actions.setMaxSizeMb}
        isRequired={actions.isRequired}
        setIsRequired={actions.setIsRequired}
        displayOrder={actions.displayOrder}
        setDisplayOrder={actions.setDisplayOrder}
        errors={actions.errors}
        isSaving={actions.saveMutation.isPending}
        onSubmit={actions.handleSubmit}
        onClose={() => actions.setModalOpen(false)}
      />

      {/* DELETE CONFIRM */}
      <ConfirmDialog
        open={Boolean(actions.deleteConfirmId)}
        title="Belge Türünü Sil"
        description="Bu belge türünü silmek istediğinize emin misiniz? Bu işlem geri alınamaz."
        confirmLabel="Evet, Sil"
        cancelLabel="Vazgeç"
        variant="danger"
        onConfirm={() => actions.deleteConfirmId && actions.deleteMutation.mutate(actions.deleteConfirmId)}
        onCancel={() => actions.setDeleteConfirmId(null)}
      />
    </>
  )
}
