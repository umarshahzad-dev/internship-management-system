import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Announcement } from '../../announcement/api/announcement.api'
import { AcademicAnnouncementsPage } from './AcademicAnnouncementsPage'

const mocks = vi.hoisted(() => ({
  user: { role: 'ACADEMIC', departmentId: 'department-a' },
  data: [] as Announcement[],
  refetch: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}))

vi.mock('../../auth/auth-context', () => ({
  useAuth: () => ({ user: mocks.user }),
}))

vi.mock('../../announcement/hooks', () => ({
  useAdminAnnouncements: () => ({
    data: mocks.data,
    isLoading: false,
    isError: false,
    refetch: mocks.refetch,
  }),
  useCreateAnnouncement: () => ({ mutateAsync: mocks.create, isPending: false }),
  useUpdateAnnouncement: () => ({ mutateAsync: mocks.update, isPending: false }),
  useDeleteAnnouncement: () => ({ mutateAsync: mocks.remove, isPending: false }),
}))

function announcement(
  id: string,
  title: string,
  departmentId: string | null,
  isActive: boolean,
): Announcement {
  return {
    id,
    title,
    content: 'Staj başvurusu bilgileri',
    targetRoles: ['STUDENT'],
    departmentId,
    expiresAt: null,
    isActive,
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
  }
}

function renderPage() {
  return render(
    <MemoryRouter>
      <AcademicAnnouncementsPage />
    </MemoryRouter>,
  )
}

describe('AcademicAnnouncementsPage', () => {
  beforeEach(() => {
    mocks.user = { role: 'ACADEMIC', departmentId: 'department-a' }
    mocks.data = [
      announcement('own-active', 'Bölüm başvurusu', 'department-a', true),
      announcement('university-active', 'Üniversite duyurusu', null, true),
      announcement('other-active', 'Diğer bölüm duyurusu', 'department-b', true),
      announcement('own-draft', 'Bölüm taslağı', 'department-a', false),
    ]
    mocks.refetch.mockReset()
    mocks.create.mockReset().mockResolvedValue(undefined)
    mocks.update.mockReset().mockResolvedValue(undefined)
    mocks.remove.mockReset().mockResolvedValue(undefined)
  })

  it('shows university and own-department announcements, then applies existing status and search filters', () => {
    renderPage()

    expect(screen.getByText('Bölüm başvurusu')).toBeVisible()
    expect(screen.getByText('Üniversite duyurusu')).toBeVisible()
    expect(screen.queryByText('Diğer bölüm duyurusu')).not.toBeInTheDocument()
    expect(screen.queryByText('Bölüm taslağı')).not.toBeInTheDocument()

    fireEvent.change(screen.getByRole('combobox', { name: 'Durum' }), {
      target: { value: '' },
    })
    expect(screen.getByText('Bölüm taslağı')).toBeVisible()
    expect(screen.queryByText('Diğer bölüm duyurusu')).not.toBeInTheDocument()

    fireEvent.change(screen.getByPlaceholderText('Başlık veya içerik ara…'), {
      target: { value: 'taslağı' },
    })
    expect(screen.getByText('Bölüm taslağı')).toBeVisible()
    expect(screen.queryByText('Bölüm başvurusu')).not.toBeInTheDocument()
    expect(screen.queryByText('Üniversite duyurusu')).not.toBeInTheDocument()
  })

  it('creates an announcement with the existing academic department scope and payload', async () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Yeni Duyuru Ekle' }))

    const dialog = screen.getByRole('dialog')
    fireEvent.change(within(dialog).getByLabelText('Duyuru Başlığı *'), {
      target: { value: '  Yaz stajı  ' },
    })
    fireEvent.change(within(dialog).getByLabelText('Duyuru Metni *'), {
      target: { value: '  Başvurular başladı.  ' },
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Kaydet ve Yayınla' }))

    await waitFor(() => {
      expect(mocks.create).toHaveBeenCalledWith({
        title: 'Yaz stajı',
        content: 'Başvurular başladı.',
        targetRoles: ['STUDENT', 'ACADEMIC', 'ADMINISTRATIVE'],
        departmentId: 'department-a',
        expiresAt: null,
        isActive: true,
      })
    })
  })

  it('loads an existing draft into the form and preserves its inactive edit payload', async () => {
    renderPage()
    fireEvent.change(screen.getByRole('combobox', { name: 'Durum' }), {
      target: { value: '' },
    })
    const draftRow = screen.getByRole('row', { name: /Bölüm taslağı/ })
    fireEvent.click(within(draftRow).getByRole('button', { name: 'Düzenle' }))

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByRole('heading', { name: 'Duyuruyu Düzenle' })).toBeVisible()
    expect(within(dialog).getByLabelText('Duyuru Başlığı *')).toHaveValue('Bölüm taslağı')
    expect(within(dialog).getByLabelText('Yayın Durumu')).toHaveValue('false')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Kaydet ve Yayınla' }))

    await waitFor(() => {
      expect(mocks.update).toHaveBeenCalledWith({
        id: 'own-draft',
        payload: {
          title: 'Bölüm taslağı',
          content: 'Staj başvurusu bilgileri',
          targetRoles: ['STUDENT', 'ACADEMIC', 'ADMINISTRATIVE'],
          departmentId: 'department-a',
          expiresAt: null,
          isActive: false,
        },
      })
    })
  })

  it('keeps announcement deletion behind confirmation and leaves cancel side-effect free', async () => {
    renderPage()
    const row = screen.getByRole('row', { name: /Üniversite duyurusu/ })

    fireEvent.click(within(row).getByRole('button', { name: 'Sil' }))
    const firstDialog = screen.getByRole('dialog')
    expect(within(firstDialog).getByRole('heading', { name: 'Duyuruyu Sil' })).toBeVisible()
    fireEvent.click(within(firstDialog).getByRole('button', { name: 'Vazgeç' }))
    expect(mocks.remove).not.toHaveBeenCalled()

    fireEvent.click(within(row).getByRole('button', { name: 'Sil' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Sil' }))

    await waitFor(() => {
      expect(mocks.remove).toHaveBeenCalledWith('university-active')
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })
})
