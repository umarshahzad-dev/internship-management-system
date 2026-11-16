import { useState } from 'react'
import type { UserProfile } from '../../auth'
import type { Announcement } from '../api/announcement.api'

type AnnouncementCreatePayload = Omit<Announcement, 'id' | 'createdAt' | 'updatedAt'>
type AnnouncementUpdatePayload = Partial<AnnouncementCreatePayload>

interface UseAnnouncementFormOptions {
  user: UserProfile | null
  createAnnouncement: (payload: AnnouncementCreatePayload) => Promise<Announcement>
  updateAnnouncement: (input: { id: string; payload: AnnouncementUpdatePayload }) => Promise<Announcement>
}

export function useAnnouncementForm({
  user,
  createAnnouncement,
  updateAnnouncement,
}: UseAnnouncementFormOptions) {
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Announcement | null>(null)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [active, setActive] = useState('true')
  const [scopeDepartmentId, setScopeDepartmentId] = useState('')
  const [errors, setErrors] = useState<{ title?: string; content?: string }>({})

  const open = (item?: Announcement) => {
    setModalOpen(true)
    setEditing(item ?? null)
    setTitle(item?.title ?? '')
    setContent(item?.content ?? '')
    setActive(item?.isActive === false ? 'false' : 'true')
    setScopeDepartmentId(item?.departmentId ?? '')
    setErrors({})
  }

  const close = () => {
    setModalOpen(false)
    setEditing(null)
    setErrors({})
  }

  const save = async () => {
    const next = {
      title: title.trim() ? undefined : 'Bu alan zorunludur',
      content: content.trim() ? undefined : 'Bu alan zorunludur',
    }
    setErrors(next)
    if (next.title || next.content) return

    const payload: AnnouncementCreatePayload = {
      title: title.trim(),
      content: content.trim(),
      targetRoles: ['STUDENT', 'ACADEMIC', 'ADMINISTRATIVE'],
      departmentId:
        user?.role === 'ACADEMIC'
          ? user.departmentId ?? null
          : scopeDepartmentId || null,
      expiresAt: null,
      isActive: active === 'true',
    }

    if (editing) await updateAnnouncement({ id: editing.id, payload })
    else await createAnnouncement(payload)

    setEditing(null)
    setModalOpen(false)
  }

  return {
    modalOpen,
    editing,
    title,
    content,
    active,
    scopeDepartmentId,
    errors,
    valid: Boolean(title.trim() && content.trim()),
    open,
    close,
    save,
    setTitle: (value: string) => {
      setTitle(value)
      setErrors({ ...errors, title: undefined })
    },
    setContent: (value: string) => {
      setContent(value)
      setErrors({ ...errors, content: undefined })
    },
    setActive,
    setScopeDepartmentId,
  }
}
