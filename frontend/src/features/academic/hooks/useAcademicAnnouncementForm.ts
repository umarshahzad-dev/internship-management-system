import { useState } from 'react'
import {
  useCreateAnnouncement,
  useUpdateAnnouncement,
  type Announcement,
} from '../../announcement'

export function useAcademicAnnouncementForm(departmentId: string | null | undefined) {
  const create = useCreateAnnouncement()
  const update = useUpdateAnnouncement()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Announcement | null>(null)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [active, setActive] = useState('true')
  const [errors, setErrors] = useState<{ title?: string; content?: string }>({})

  const open = (item?: Announcement) => {
    setModalOpen(true)
    setEditing(item ?? null)
    setTitle(item?.title ?? '')
    setContent(item?.content ?? '')
    setActive(item?.isActive === false ? 'false' : 'true')
    setErrors({})
  }

  const close = () => {
    setModalOpen(false)
    setEditing(null)
    setErrors({})
  }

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
      departmentId: departmentId ?? null,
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

  return {
    modalOpen,
    editing,
    title,
    content,
    active,
    errors,
    isSaving: create.isPending || update.isPending,
    valid: Boolean(title.trim() && content.trim()),
    open,
    close,
    save,
    setActive,
    changeTitle: (value: string) => {
      setTitle(value)
      setErrors({ ...errors, title: undefined })
    },
    changeContent: (value: string) => {
      setContent(value)
      setErrors({ ...errors, content: undefined })
    },
  }
}
