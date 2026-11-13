import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ConfirmDialog } from '../../../components/ui'
import { invalidateDomainQueries } from '../../../lib/mutation-invalidation'
import { queryKeys } from '../../../lib/query-keys'
import type { UserRole } from '../../auth/auth.types'
import {
  fetchInternshipChecklistDocumentTypes,
  fetchInternshipChecklistDocuments,
  performInternshipListAction,
  updateInternshipDraft,
} from '../api/operations'
import type { InternshipListItem } from '../internship.types'
import { InternshipDraftEditForm } from './InternshipDraftEditForm'

interface InternshipRowActionsProps {
  row: InternshipListItem
  role: UserRole
}

export function InternshipRowActions({ row, role }: InternshipRowActionsProps) {
  const client = useQueryClient()
  const [confirm, setConfirm] = useState<'submit' | 'withdraw' | 'complete' | null>(null)
  const [editing, setEditing] = useState(false)
  const action = useMutation({
    mutationFn: (name: 'submit' | 'withdraw' | 'complete') =>
      performInternshipListAction(row.id, name),
    onSuccess: () =>
      invalidateDomainQueries(client, [
        queryKeys.internships.all,
        queryKeys.internships.detail(row.id),
      ]),
  })
  const edit = useMutation({
    mutationFn: (value: { companyId: string; startDate: string; endDate: string }) =>
      updateInternshipDraft(row.id, value),
    onSuccess: () => {
      setEditing(false)
      void invalidateDomainQueries(client, [
        queryKeys.internships.all,
        queryKeys.internships.detail(row.id),
      ])
    },
  })
  const checklistApplies = role === 'STUDENT' && row.status === 'DRAFT'
  const required = useQuery({
    queryKey: ['internships', row.id, 'required-documents'],
    queryFn: async () => {
      const [documents, documentTypes] = await Promise.all([
        fetchInternshipChecklistDocuments(row.id),
        fetchInternshipChecklistDocumentTypes(),
      ])
      const requiredTypes = documentTypes.filter(
        (type) => type.isRequired && (type.source ?? 'EXTERNAL_UPLOAD') === 'EXTERNAL_UPLOAD',
      )
      return requiredTypes.every((type) =>
        documents.some(
          (document) => document.documentTypeId === type.id && document.status === 'ACCEPTED',
        ),
      )
    },
    enabled: checklistApplies,
  })
  const label = confirm === 'submit' ? 'Gönder' : confirm === 'withdraw' ? 'Geri çek' : 'Tamamla'
  const canSubmit = role !== 'STUDENT' || !checklistApplies || required.data === true

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Link
          className="font-semibold text-navy underline-offset-4 hover:text-red hover:underline"
          to={`/internships/${row.id}`}
        >
          Detayı aç
        </Link>
        {role === 'STUDENT' &&
        (row.status === 'DRAFT' ||
          row.status === 'REVISION' ||
          row.status === 'REVISION_REQUESTED' ||
          row.status === 'REVISION_REQUIRED') ? (
          <button
            type="button"
            className="font-semibold text-navy underline hover:text-red"
            onClick={() => setEditing((open) => !open)}
          >
            Düzenle
          </button>
        ) : null}
        {role === 'STUDENT' && row.status === 'DRAFT' ? (
          <button
            type="button"
            disabled={!canSubmit}
            title={!canSubmit ? 'Gönderim için zorunlu belgeleri kabul ettirin.' : undefined}
            className="font-semibold text-navy underline hover:text-red disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => setConfirm('submit')}
          >
            Gönder
          </button>
        ) : null}
        {role === 'STUDENT' &&
        ['PENDING_EMPLOYER', 'PENDING_COMMISSION', 'SUBMITTED'].includes(row.status) ? (
          <button
            type="button"
            className="font-semibold text-red underline"
            onClick={() => setConfirm('withdraw')}
          >
            Geri çek
          </button>
        ) : null}
        {role === 'STUDENT' && row.status === 'ONGOING' ? (
          <button
            type="button"
            className="font-semibold text-red underline"
            onClick={() => setConfirm('complete')}
          >
            Tamamla
          </button>
        ) : null}
      </div>
      {checklistApplies && !canSubmit ? (
        <p className="text-xs text-red">Zorunlu belgeler kabul edilmeden gönderim yapılamaz.</p>
      ) : null}
      {editing ? (
        <div className="mt-3 min-w-[32rem] rounded border border-gray-200 bg-gray-50 p-3">
          <InternshipDraftEditForm
            initial={row}
            loading={edit.isPending}
            onCancel={() => setEditing(false)}
            onSubmit={(value) => void edit.mutateAsync(value)}
          />
        </div>
      ) : null}
      <ConfirmDialog
        open={Boolean(confirm)}
        title={`${label} işlemini onayla`}
        description="Bu durum değişikliği staj akışını etkiler."
        confirmLabel={label}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          if (confirm) {
            void action.mutateAsync(confirm).finally(() => setConfirm(null))
          }
        }}
      />
    </>
  )
}
