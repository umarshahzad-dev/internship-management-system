import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Button, Input, Panel } from '../../../components/ui'
import { invalidateDomainQueries } from '../../../lib/mutation-invalidation'
import { queryKeys } from '../../../lib/query-keys'
import { createInternshipDraft } from '../api/operations'

interface InternshipDraftCreatePanelProps {
  open: boolean
  onClose: () => void
}

export function InternshipDraftCreatePanel({ open, onClose }: InternshipDraftCreatePanelProps) {
  const client = useQueryClient()
  const [draft, setDraft] = useState({ companyId: '', startDate: '', endDate: '' })
  const createDraft = useMutation({
    mutationFn: () => createInternshipDraft(draft),
    onSuccess: () => {
      onClose()
      void invalidateDomainQueries(client, [queryKeys.internships.all])
    },
  })

  if (!open) return null

  return (
    <Panel className="mb-4" title="Taslak staj başvurusu">
      <div className="grid gap-3 sm:grid-cols-3">
        <Input
          label="Kurum ID"
          value={draft.companyId}
          onChange={(event) => setDraft({ ...draft, companyId: event.target.value })}
        />
        <Input
          label="Başlangıç"
          type="date"
          value={draft.startDate}
          onChange={(event) => setDraft({ ...draft, startDate: event.target.value })}
        />
        <Input
          label="Bitiş"
          type="date"
          value={draft.endDate}
          onChange={(event) => setDraft({ ...draft, endDate: event.target.value })}
        />
      </div>
      <div className="mt-4 flex gap-2">
        <Button loading={createDraft.isPending} onClick={() => void createDraft.mutateAsync()}>
          Taslağı oluştur
        </Button>
        <Button variant="outline" onClick={onClose}>
          Vazgeç
        </Button>
      </div>
    </Panel>
  )
}
