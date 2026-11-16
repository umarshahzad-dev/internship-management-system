import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastContext } from '../../../components/ui/toast-context'
import * as auth from '../../auth/auth.service'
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

function mockCurrentProfile(
  contactDetails: { phone: string | null; address: string | null } = {
    phone: null,
    address: null,
  },
) {
  vi.spyOn(profileApi, 'fetchCurrentUserProfile').mockResolvedValue({
    id: 'user-1',
    email: 'ada@example.test',
    firstName: 'Ada',
    lastName: 'Yılmaz',
    role: 'ACADEMIC',
    departmentId: 'department-1',
    departmentName: 'Yazılım Mühendisliği',
    profilePhotoPath: null,
    ...contactDetails,
  })
}

describe('ProfilePage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    toast.addToast.mockClear()
  })

  it('keeps identity read-only and saves trimmed contact details with existing feedback', async () => {
    mockCurrentProfile({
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

  it('rejects a matching password shorter than eight characters without calling the API', async () => {
    mockCurrentProfile()
    const changePassword = vi.spyOn(auth, 'changePassword')
    renderPage()

    await screen.findByText('Ada Yılmaz')
    fireEvent.click(screen.getByRole('button', { name: 'Şifre Değiştir' }))
    fireEvent.change(screen.getByLabelText('Mevcut Şifre'), { target: { value: 'old-password' } })
    fireEvent.change(screen.getByLabelText('Yeni Şifre'), { target: { value: 'short12' } })
    fireEvent.change(screen.getByLabelText('Yeni Şifre (Tekrar)'), {
      target: { value: 'short12' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Şifreyi Güncelle' }))

    expect(await screen.findByText('Yeni şifre en az 8 karakter olmalıdır.')).toBeVisible()
    expect(changePassword).not.toHaveBeenCalled()
  })

  it('closes and resets the password form after a successful change', async () => {
    mockCurrentProfile()
    const changePassword = vi.spyOn(auth, 'changePassword').mockResolvedValue()
    renderPage()

    await screen.findByText('Ada Yılmaz')
    fireEvent.click(screen.getByRole('button', { name: 'Şifre Değiştir' }))
    fireEvent.change(screen.getByLabelText('Mevcut Şifre'), { target: { value: 'old-password' } })
    fireEvent.change(screen.getByLabelText('Yeni Şifre'), { target: { value: 'new-password-1' } })
    fireEvent.change(screen.getByLabelText('Yeni Şifre (Tekrar)'), {
      target: { value: 'new-password-1' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Şifreyi Güncelle' }))

    await waitFor(() => expect(changePassword).toHaveBeenCalledWith('old-password', 'new-password-1'))
    expect(toast.addToast).toHaveBeenCalledWith({
      variant: 'success',
      title: 'Şifre Güncellendi',
      message: 'Şifreniz başarıyla değiştirildi.',
    })
    await waitFor(() => expect(screen.queryByText('Şifre Değiştirme')).not.toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: 'Şifre Değiştir' }))
    expect(screen.getByLabelText('Mevcut Şifre')).toHaveValue('')
    expect(screen.getByLabelText('Yeni Şifre')).toHaveValue('')
    expect(screen.getByLabelText('Yeni Şifre (Tekrar)')).toHaveValue('')
  })

  it('shows the existing API error and keeps the password modal open after failure', async () => {
    mockCurrentProfile()
    vi.spyOn(auth, 'changePassword').mockRejectedValue({
      code: 'API_ERROR',
      message: 'Current password is incorrect',
      status: 400,
    })
    renderPage()

    await screen.findByText('Ada Yılmaz')
    fireEvent.click(screen.getByRole('button', { name: 'Şifre Değiştir' }))
    fireEvent.change(screen.getByLabelText('Mevcut Şifre'), { target: { value: 'wrong-password' } })
    fireEvent.change(screen.getByLabelText('Yeni Şifre'), { target: { value: 'new-password-1' } })
    fireEvent.change(screen.getByLabelText('Yeni Şifre (Tekrar)'), {
      target: { value: 'new-password-1' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Şifreyi Güncelle' }))

    expect(await screen.findByText('Current password is incorrect')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Şifreyi Güncelle' })).toBeEnabled()
    expect(toast.addToast).not.toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Şifre Güncellendi' }),
    )
  })
})
