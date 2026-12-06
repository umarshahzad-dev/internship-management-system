import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Announcement } from '../api/announcement.api'
import { AdminAnnouncementsPage } from './AdminAnnouncementsPage'

const mocks = vi.hoisted(() => ({
  user: { role: 'ADMIN', departmentId: 'admin-department' },
  items: [] as Announcement[],
  departments: [{ id: 'department-1', name: 'Bilgisayar Mühendisliği' }],
  refetch: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}))

vi.mock('../hooks', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../hooks')>()

  return {
    ...actual,
    useAdminAnnouncements: () => ({
      data: mocks.items,
      isLoading: false,
      isError: false,
      refetch: mocks.refetch,
    }),
    useCreateAnnouncement: () => ({ mutateAsync: mocks.create, isPending: false }),
    useUpdateAnnouncement: () => ({ mutateAsync: mocks.update, isPending: false }),
    useDeleteAnnouncement: () => ({ mutateAsync: mocks.remove, isPending: false }),
  }
})

vi.mock('../../auth/auth-context', () => ({
  useAuth: () => ({ user: mocks.user }),
}))

vi.mock('../../departments/hooks/useDepartments', () => ({
  useDepartments: () => ({ data: mocks.departments }),
}))

function renderPage() {
  return render(
    <MemoryRouter>
      <AdminAnnouncementsPage />
    </MemoryRouter>,
  )
}

describe('AdminAnnouncementsPage', () => {
  afterEach(() => {
    mocks.user = { role: 'ADMIN', departmentId: 'admin-department' }
    mocks.items = []
    mocks.refetch.mockReset()
    mocks.create.mockReset().mockResolvedValue(undefined)
    mocks.update.mockReset().mockResolvedValue(undefined)
    mocks.remove.mockReset().mockResolvedValue(undefined)
  })

  it('creates an announcement with the selected department and existing role scope', async () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Yeni Duyuru Ekle' }))

    const dialog = screen.getByRole('dialog')
    fireEvent.change(within(dialog).getByLabelText('Başlık'), { target: { value: '  Dönem duyurusu  ' } })
    fireEvent.change(within(dialog).getByLabelText('İçerik'), { target: { value: '  Başvuru başladı.  ' } })
    fireEvent.change(within(dialog).getByLabelText('Kapsam'), { target: { value: 'department-1' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Kaydet' }))

    await waitFor(() => {
      expect(mocks.create).toHaveBeenCalledWith({
        title: 'Dönem duyurusu',
        content: 'Başvuru başladı.',
        targetRoles: ['STUDENT', 'ACADEMIC', 'ADMINISTRATIVE'],
        departmentId: 'department-1',
        expiresAt: null,
        isActive: true,
      })
    })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('uses the academic user department and hides the scope selector', async () => {
    mocks.user = { role: 'ACADEMIC', departmentId: 'academic-department' }
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Yeni Duyuru Ekle' }))

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).queryByLabelText('Kapsam')).not.toBeInTheDocument()
    fireEvent.change(within(dialog).getByLabelText('Başlık'), { target: { value: 'Akademik bilgi' } })
    fireEvent.change(within(dialog).getByLabelText('İçerik'), { target: { value: 'Bilgilendirme' } })
    fireEvent.change(within(dialog).getByLabelText('Durum'), { target: { value: 'false' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Kaydet' }))

    await waitFor(() => {
      expect(mocks.create).toHaveBeenCalledWith({
        title: 'Akademik bilgi',
        content: 'Bilgilendirme',
        targetRoles: ['STUDENT', 'ACADEMIC', 'ADMINISTRATIVE'],
        departmentId: 'academic-department',
        expiresAt: null,
        isActive: false,
      })
    })
  })

  it('updates an existing announcement with trimmed fields and its selected scope', async () => {
    mocks.items = [{
      id: 'announcement-edit-1',
      title: 'Old title',
      content: 'Old content',
      targetRoles: ['STUDENT'],
      departmentId: 'department-1',
      expiresAt: null,
      isActive: false,
      createdAt: '2026-01-01',
      updatedAt: '2026-01-01',
    }]
    renderPage()
    fireEvent.change(screen.getByLabelText('Durum'), { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: 'Düzenle' }))

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByRole('heading', { name: 'Duyuruyu düzenle' })).toBeVisible()
    fireEvent.change(within(dialog).getByLabelText('Başlık'), { target: { value: '  New title ' } })
    fireEvent.change(within(dialog).getByLabelText('İçerik'), { target: { value: ' New content  ' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Kaydet' }))

    await waitFor(() => {
      expect(mocks.update).toHaveBeenCalledWith({
        id: 'announcement-edit-1',
        payload: {
          title: 'New title',
          content: 'New content',
          targetRoles: ['STUDENT', 'ACADEMIC', 'ADMINISTRATIVE'],
          departmentId: 'department-1',
          expiresAt: null,
          isActive: false,
        },
      })
    })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('reinitializes the form when closing an edit and opening a new announcement', () => {
    mocks.items = [{
      id: 'announcement-edit-1',
      title: 'Old title',
      content: 'Old content',
      targetRoles: ['STUDENT'],
      departmentId: 'department-1',
      expiresAt: null,
      isActive: true,
      createdAt: '2026-01-01',
      updatedAt: '2026-01-01',
    }]
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Düzenle' }))
    fireEvent.change(screen.getByLabelText('Başlık'), { target: { value: 'Unsaved change' } })
    fireEvent.click(screen.getByRole('button', { name: 'Kapat' }))
    fireEvent.click(screen.getByRole('button', { name: 'Yeni Duyuru Ekle' }))

    expect(screen.getByLabelText('Başlık')).toHaveValue('')
    expect(screen.getByLabelText('İçerik')).toHaveValue('')
  })

  it('filters announcements by Turkish text and active status', () => {
    mocks.items = [
      {
        id: 'active-1',
        title: 'İşletme Başvurusu',
        content: 'Dönem bilgisi',
        targetRoles: [],
        departmentId: null,
        expiresAt: null,
        isActive: true,
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'draft-1',
        title: 'İşletme Taslağı',
        content: 'Dönem bilgisi',
        targetRoles: [],
        departmentId: null,
        expiresAt: null,
        isActive: false,
        createdAt: '',
        updatedAt: '',
      },
    ]
    renderPage()

    expect(screen.getByText('İşletme Başvurusu')).toBeVisible()
    expect(screen.queryByText('İşletme Taslağı')).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Durum'), { target: { value: '' } })
    expect(screen.getByText('İşletme Taslağı')).toBeVisible()
    fireEvent.change(screen.getByPlaceholderText('Başlık veya içerik ara'), { target: { value: 'başvuru' } })
    expect(screen.getByText('İşletme Başvurusu')).toBeVisible()
    expect(screen.queryByText('İşletme Taslağı')).not.toBeInTheDocument()
  })

  it('keeps the current announcement table date, scope, and status labels', () => {
    mocks.items = [
      {
        id: 'known-department',
        title: 'Known scope',
        content: 'Content',
        targetRoles: [],
        departmentId: 'department-1',
        expiresAt: null,
        isActive: false,
        createdAt: '2026-01-15T12:00:00.000Z',
        updatedAt: '2026-01-15T12:00:00.000Z',
      },
      {
        id: 'unknown-department',
        title: 'Unknown scope',
        content: 'Content',
        targetRoles: [],
        departmentId: 'missing-department',
        expiresAt: null,
        isActive: true,
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'global-scope',
        title: 'Global scope',
        content: 'Content',
        targetRoles: [],
        departmentId: null,
        expiresAt: null,
        isActive: true,
        createdAt: '',
        updatedAt: '',
      },
    ]
    renderPage()
    fireEvent.change(screen.getByLabelText('Durum'), { target: { value: '' } })

    const table = within(screen.getByRole('table'))
    expect(table.getByText('Bilgisayar Mühendisliği')).toBeVisible()
    expect(table.getByText('Bölüm')).toBeVisible()
    expect(table.getByText('Tüm Üniversite')).toBeVisible()
    expect(table.getByText(new Date('2026-01-15T12:00:00.000Z').toLocaleDateString('tr-TR'))).toBeVisible()
    expect(table.getAllByText('—')).toHaveLength(2)
    expect(table.getByText('Taslak')).toBeVisible()
    expect(table.getAllByText('Aktif')).toHaveLength(2)
  })

  it('confirms deletion and calls the existing delete operation', async () => {
    mocks.items = [{
      id: 'announcement-1',
      title: 'Notice',
      content: 'Content',
      targetRoles: [],
      departmentId: null,
      expiresAt: null,
      isActive: true,
      createdAt: '',
      updatedAt: '',
    }]
    renderPage()

    fireEvent.click(screen.getByRole('button', { name: 'Sil' }))
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByRole('heading', { name: 'Duyuruyu sil' })).toBeVisible()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Sil' }))

    await waitFor(() => expect(mocks.remove).toHaveBeenCalledWith('announcement-1'))
  })
})
