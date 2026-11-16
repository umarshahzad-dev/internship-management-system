/* oxlint-disable react(only-export-components), react-hooks(exhaustive-deps) */
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import {
  ConfirmDialog,
  FileUpload,
  PageHeader,
  Panel,
  Select,
  Textarea,
} from '../../../components/ui'
import { queryKeys } from '../../../lib/query-keys'
import { canReviewDocuments } from '../../../routes/capabilities'
import { DocumentTitle } from '../../../routes/pages'
import type { UserRole } from '../../auth'
import { useTableUrlState } from '../../shared'
import {
  filterAndSortApplicationDocuments,
  buildDocumentChecklist,
} from '../model/documents'
import {
  fetchInternshipDocuments,
  fetchRequiredDocumentTypes,
} from '../api/documents'
import { InternshipDocumentsTablePanel } from '../components/InternshipDocumentsTablePanel'
import { useInternshipDocumentActions } from '../hooks/useInternshipDocumentActions'

export type { ApplicationDocument, RequiredDocumentType } from '../model/documents'
export { buildDocumentChecklist } from '../model/documents'

// oxlint-disable-next-line react(only-export-components)
export function canReviewApplicationDocument(role: UserRole, status?: string) {
  return canReviewDocuments(role, status)
}

export function InternshipDocumentsPage({ role = 'STUDENT' }: { role?: UserRole }) {
  const { id } = useParams<{ id: string }>()
  const table = useTableUrlState()
  const query = useQuery({
    queryKey: [...queryKeys.internships.detail(id ?? ''), 'documents'],
    queryFn: () => fetchInternshipDocuments(String(id)),
    enabled: Boolean(id),
  })
  const documentTypes = useQuery({
    queryKey: queryKeys.documentTypes.all,
    queryFn: fetchRequiredDocumentTypes,
  })
  const actions = useInternshipDocumentActions(id)

  const rows = query.data ?? []
  const filteredRows = useMemo(
    () => filterAndSortApplicationDocuments(rows, table.search, table.sort),
    [rows, table.search, table.sort],
  )
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / table.pageSize))
  const pageRows = filteredRows.slice(
    (table.page - 1) * table.pageSize,
    table.page * table.pageSize,
  )
  const checklist = buildDocumentChecklist(documentTypes.data ?? [], rows)
  const hasPendingRequired = checklist.some((item) => item.status !== 'ACCEPTED')

  return (
    <>
      <DocumentTitle title="Staj belgeleri" />
      <PageHeader
        title="Staj belgeleri"
        description="Belgelerinizi yükleyin, sürümlerini ve kontrol durumunu izleyin."
        backHref={id ? `/internships/${id}` : '/internships'}
        backLabel="Staj detayına dön"
      />
      {role === 'STUDENT' ? (
        <Panel
          title="Zorunlu belge kontrol listesi"
          description={
            hasPendingRequired
              ? 'Gönderim öncesinde tüm zorunlu belgeler kabul edilmelidir.'
              : 'Tüm zorunlu belgeler kabul edildi.'
          }
        >
          <div className="grid gap-2">
            {checklist.length === 0 ? (
              <p className="text-sm text-gray-500">
                Bu staj için zorunlu harici belge tanımlanmamış.
              </p>
            ) : (
              checklist.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between border-b border-gray-100 py-2 text-sm"
                >
                  <span className="font-medium text-navy">{item.name}</span>
                  <span
                    className={
                      item.status === 'ACCEPTED'
                        ? 'text-green-700'
                        : item.status === 'REJECTED'
                          ? 'text-red'
                          : 'text-gray-500'
                    }
                  >
                    {item.status} · v{item.versionNumber}
                  </span>
                </div>
              ))
            )}
          </div>
        </Panel>
      ) : null}
      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1.5fr]">
        <Panel title={role === 'STUDENT' ? 'Yeni belge' : 'Belge kontrolü'}>
          {role === 'STUDENT' ? (
            <>
              <Select
                label="Belge türü"
                value={actions.documentTypeId}
                onChange={(event) => actions.setDocumentTypeId(event.target.value)}
                options={(documentTypes.data ?? []).map((item) => ({
                  value: item.id,
                  label: `${item.name}${item.isRequired ? ' · zorunlu' : ''}`,
                }))}
              />
              <div className="mt-3">
                <FileUpload
                  label="Belge dosyası"
                  disabled={!actions.documentTypeId}
                  onFilesSelected={(files) => {
                    const file = files[0]
                    if (file) void actions.upload(file)
                  }}
                />
              </div>
              <p className="mt-3 text-xs text-gray-500">Her yükleme yeni bir versiyon oluşturur.</p>
            </>
          ) : (
            <p className="text-sm text-gray-600">
              Belgeleri kabul edin veya reddedin. Red işlemi için gerekçe zorunludur.
            </p>
          )}
        </Panel>
        <InternshipDocumentsTablePanel
          role={role}
          query={query}
          filteredRows={filteredRows}
          pageRows={pageRows}
          table={{
            search: table.search,
            sort: table.sort,
            onSearchChange: (value) => table.update({ search: value }),
            onSortChange: (value) => table.update({ sort: value }),
          }}
          pagination={{
            page: Math.min(table.page, totalPages),
            totalPages,
            onPageChange: (page) => table.update({ page }),
          }}
          review={{
            message: actions.reviewMessage,
            error: actions.reviewError,
            isPending: actions.reviewPending,
            variables: actions.reviewVariables,
            onAccept: actions.acceptDocument,
            onReject: actions.startDocumentRejection,
          }}
        />
      </div>
      <ConfirmDialog
        open={Boolean(actions.rejectingId)}
        title="Belgeyi reddet"
        description="Red gerekçesi başvuru sahibine gösterilir ve zorunludur."
        confirmLabel="Reddet"
        confirmDisabled={!actions.reason.trim() || actions.reviewPending}
        confirmLoading={actions.reviewPending}
        onCancel={actions.cancelRejection}
        onConfirm={actions.confirmRejection}
      >
        <Textarea
          label="Red gerekçesi"
          value={actions.reason}
          onChange={(event) => actions.setReason(event.target.value)}
        />
        {actions.reviewError ? (
          <p className="mt-2 text-sm text-red" role="alert">
            {actions.reviewError}
          </p>
        ) : null}
      </ConfirmDialog>
    </>
  )
}
