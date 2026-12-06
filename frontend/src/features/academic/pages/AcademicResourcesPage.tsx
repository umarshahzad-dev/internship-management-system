import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { DocumentTitle } from '../../../components/ui'
import { AcademicResourceUploadForm } from '../components/AcademicResourceUploadForm'
import { AcademicResourceList } from '../components/AcademicResourceList'
import { fetchResources } from '../api'
import type { ResourceItem } from '../api'
import {
  PageHeader,
  Panel,
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  ConfirmDialog,
} from '../../../components/ui'
import { useAcademicResourceActions, useAcademicResourceDownload } from '../hooks'

export function AcademicResourcesPage() {
  const actions = useAcademicResourceActions()
  const downloadResourceFile = useAcademicResourceDownload()

  // Query resources
  const { data: resources, isLoading, isError, refetch } = useQuery<ResourceItem[]>({
    queryKey: ['academic', 'resources'],
    queryFn: fetchResources,
  })

  return (
    <>
      <DocumentTitle title="Bölüm Yardımcı Dokümanları" />
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <PageHeader
            title="Yardımcı Dokümanlar ve Dosya Sürücüsü"
            description="Bölüm öğrencilerinin erişimine açık staj yönergeleri, defter yazım kılavuzları ve örnek belgeleri yönetin."
            backHref="/academic/dashboard"
            backLabel="Çalışma alanına dön"
          />
          <Button
            variant="primary"
            onClick={actions.openUploadModal}
            className="flex items-center gap-1.5 shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Yeni Dosya Yükle</span>
          </Button>
        </div>

        <Panel>
          {isLoading ? (
            <LoadingState label="Dosyalar yükleniyor…" />
          ) : isError ? (
            <ErrorState
              title="Dosyalar alınamadı"
              message="Kaynak dosyalar yüklenirken bir hata meydana geldi."
              onRetry={() => void refetch()}
            />
          ) : resources?.length === 0 ? (
            <EmptyState
              title="Kayıtlı doküman yok"
              message="Bölüm sürücüsünde henüz yüklü bir staj kılavuzu veya dosya bulunmamaktadır."
            />
          ) : (
            <AcademicResourceList
              resources={resources ?? []}
              onDelete={actions.setDeleteConfirmId}
              onDownload={(id, title) => void downloadResourceFile(id, title)}
            />
          )}
        </Panel>
      </div>

      {/* UPLOAD MODAL */}
      <AcademicResourceUploadForm
        open={actions.uploadModalOpen}
        onClose={actions.closeUploadModal}
        title={actions.title}
        description={actions.description}
        selectedFile={actions.selectedFile}
        uploadError={actions.uploadError}
        isUploading={actions.uploadMutation.isPending}
        onTitleChange={actions.setTitle}
        onDescriptionChange={actions.setDescription}
        onFileChange={actions.setSelectedFile}
        onSubmit={actions.handleUploadSubmit}
      />

      {/* DELETE CONFIRM */}
      <ConfirmDialog
        open={Boolean(actions.deleteConfirmId)}
        title="Dokümanı Sil"
        description="Bu dosyayı silmek istediğinize emin misiniz? Öğrenciler artık bu dosyayı indiremeyecektir."
        confirmLabel="Evet, Sil"
        cancelLabel="Vazgeç"
        variant="danger"
        onConfirm={() =>
          actions.deleteConfirmId && actions.deleteMutation.mutate(actions.deleteConfirmId)
        }
        onCancel={actions.closeDeleteConfirm}
      />
    </>
  )
}
