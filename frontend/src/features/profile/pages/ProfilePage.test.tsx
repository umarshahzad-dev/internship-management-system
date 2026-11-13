import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastContext } from '../../../components/ui/toast-context'
import * as profileApi from '../api/user-profile'
import { ProfilePage } from './ProfilePage'

const toast = {
  addToast: vi.fn(() => 1),
  dismissToast: vi.fn(),
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <ToastContext.Provider value={toast}>
        <ProfilePage />
      </ToastContext.Provider>
    </QueryClientProvider>,
  )
}

describe('ProfilePage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    toast.addToast.mockClear()
  })

  it('keeps identity read-only and saves trimmed contact details with existing feedback', async () => {
    vi.spyOn(profileApi, 'fetchCurrentUserProfile').mockResolvedValue({
      id: 'user-1',
      email: 'ada@example.test',
      firstName: 'Ada',
      lastName: 'Yılmaz',
      role: 'ACADEMIC',
      departmentId: 'department-1',
      departmentName: 'Yazılım Mühendisliği',
      profilePhotoPath: null,
      phone: '5550000000',
      address: 'Meram',
    })
    const updateProfile = vi
      .spyOn(profileApi, 'updateUserProfile')
      .mockResolvedValue({ data: {} } as never)

    renderPage()

    expect(await screen.findByText('Ada Yılmaz')).toBeVisible()
    expect(screen.getByLabelText('Ad')).toBeDisabled()
    expect(screen.getByLabelText('Soyad')).toBeDisabled()

    const phone = screen.getByLabelText('İletişim Telefonu')
    const address = screen.getByPlaceholderText('Bina, Kat, Oda no veya İkamet adresi')
    expect(phone).toHaveValue('5550000000')
    expect(address).toHaveValue('Meram')

    fireEvent.change(phone, { target: { value: '  5551234567  ' } })
    fireEvent.change(address, { target: { value: '  Selçuklu  ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Değişiklikleri kaydet' }))

    await waitFor(() => {
      expect(updateProfile).toHaveBeenCalledWith({
        phone: '5551234567',
        address: 'Selçuklu',
      })
    })
    expect(toast.addToast).toHaveBeenCalledWith({
      variant: 'success',
      title: 'Başarılı',
      message: 'Profil bilgileri güncellendi.',
    })
  })
})
