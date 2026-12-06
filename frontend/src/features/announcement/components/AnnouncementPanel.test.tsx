import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AnnouncementPanel } from './AnnouncementPanel'

const mocks = vi.hoisted(() => ({
  useAnnouncements: vi.fn(),
}))

vi.mock('../hooks', () => ({
  useAnnouncements: mocks.useAnnouncements,
}))

describe('AnnouncementPanel', () => {
  beforeEach(() => {
    mocks.useAnnouncements.mockReset()
  })

  it('shows a loading message while announcements are loading', () => {
    mocks.useAnnouncements.mockReturnValue({ isLoading: true })

    render(<AnnouncementPanel />)

    expect(screen.getByText('Duyurular yükleniyor')).toBeInTheDocument()
  })

  it('offers a retry when announcements fail to load', () => {
    const refetch = vi.fn()
    mocks.useAnnouncements.mockReturnValue({ isError: true, refetch })

    render(<AnnouncementPanel />)
    fireEvent.click(screen.getByRole('button', { name: 'Tekrar dene' }))

    expect(refetch).toHaveBeenCalledOnce()
    expect(screen.getByText('Duyurular şu anda kullanılamıyor.')).toBeInTheDocument()
  })

  it('shows the empty state when no announcements are available', () => {
    mocks.useAnnouncements.mockReturnValue({ data: [], isLoading: false, isError: false })

    render(<AnnouncementPanel />)

    expect(screen.getByText('Güncel duyuru yok')).toBeInTheDocument()
    expect(
      screen.getByText('Yeni bir duyuru yayınlandığında burada görünecek.'),
    ).toBeInTheDocument()
  })

  it('renders each announcement title and preserves its content line breaks', () => {
    mocks.useAnnouncements.mockReturnValue({
      data: [
        { id: 'announcement-1', title: 'Staj takvimi', content: 'İlk satır\nİkinci satır' },
        { id: 'announcement-2', title: 'Hatırlatma', content: 'Belgelerinizi tamamlayın.' },
      ],
      isLoading: false,
      isError: false,
    })

    render(<AnnouncementPanel />)

    expect(screen.getByText('Staj takvimi')).toBeInTheDocument()
    expect(
      screen.getByText((_text, element) => element?.textContent === 'İlk satır\nİkinci satır'),
    ).toBeInTheDocument()
    expect(screen.getByText('Hatırlatma')).toBeInTheDocument()
    expect(screen.getByText('Belgelerinizi tamamlayın.')).toBeInTheDocument()
  })
})
