import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { announcementApi, type AdministrativeAnnouncement } from '../../announcement/api/announcement.api'
import { AdministrativeAnnouncementsPage } from './AdministrativeAnnouncementsPage'

const announcements: AdministrativeAnnouncement[] = [
  {
    id: 'announcement-1',
    title: 'İşletme Başvuruları',
    content: 'Dönem bilgisi',
    departmentId: null,
    createdAt: '2026-01-01',
    isActive: true,
  },
  {
    id: 'announcement-2',
    title: 'Akademik Takvim',
    content: 'Yeni dönem tarihleri',
    departmentId: 'department-1',
    createdAt: '2026-01-02',
    isActive: true,
  },
]

describe('AdministrativeAnnouncementsPage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('trims search input and matches Turkish title/content text', async () => {
    vi.spyOn(announcementApi, 'listAdministrativePortal').mockResolvedValue(announcements)
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <AdministrativeAnnouncementsPage />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(await screen.findByText('İşletme Başvuruları')).toBeVisible()
    expect(screen.getByText('Akademik Takvim')).toBeVisible()

    const searchInput = screen.getByPlaceholderText('Duyuru başlığı veya içeriği ara…')
    fireEvent.change(searchInput, { target: { value: ' İŞLETME ' } })

    expect(screen.getByText('İşletme Başvuruları')).toBeVisible()
    expect(screen.queryByText('Akademik Takvim')).not.toBeInTheDocument()

    fireEvent.change(searchInput, { target: { value: '   ' } })

    expect(screen.getByText('İşletme Başvuruları')).toBeVisible()
    expect(screen.getByText('Akademik Takvim')).toBeVisible()
  })
})
