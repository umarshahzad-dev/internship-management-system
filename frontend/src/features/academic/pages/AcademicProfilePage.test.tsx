import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastContext } from '../../../components/ui/toast-context'
import * as auth from '../../auth/auth.service'
import * as academicApi from '../api'
import type { AcademicProfileData } from '../api'
import { AcademicProfilePage } from './AcademicProfilePage'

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
        <MemoryRouter>
          <AcademicProfilePage />
        </MemoryRouter>
      </ToastContext.Provider>
    </QueryClientProvider>,
  )
}

function mockAcademicProfile() {
  vi.spyOn(academicApi, 'fetchAcademicProfile').mockResolvedValue({
    id: 'academic-1',
    email: 'ada@example.test',
    firstName: 'Ada',
    lastName: 'Yılmaz',
    role: 'ACADEMIC',
    departmentId: 'department-1',
    departmentName: 'Yazılım Mühendisliği',
    facultyName: 'Mühendislik ve Doğa Bilimleri Fakültesi',
    phone: '',
    address: '',
  } satisfies AcademicProfileData)
}

describe('AcademicProfilePage password change', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    toast.addToast.mockClear()
  })

  it('rejects a matching password shorter than eight characters without calling the API', async () => {
    mockAcademicProfile()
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
    mockAcademicProfile()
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
    mockAcademicProfile()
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

describe('AcademicProfilePage contact details', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    toast.addToast.mockClear()
  })

  it('sends only changed trimmed contact values and refreshes the profile after saving', async () => {
    mockAcademicProfile()
    const updateProfile = vi
      .spyOn(academicApi, 'updateAcademicProfile')
      .mockResolvedValue({} as never)
    const fetchProfile = vi.spyOn(academicApi, 'fetchAcademicProfile')
    renderPage()

    await screen.findByText('Ada Yılmaz')
    fireEvent.change(screen.getByLabelText('İletişim Telefonu'), {
      target: { value: '  +90 555 123 45 67  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Değişiklikleri Kaydet' }))

    await waitFor(() => expect(updateProfile).toHaveBeenCalledWith({ phone: '+90 555 123 45 67' }))
    expect(toast.addToast).toHaveBeenCalledWith({
      variant: 'success',
      title: 'Başarılı',
      message: 'İletişim bilgileriniz güncellendi.',
    })
    await waitFor(() => expect(fetchProfile).toHaveBeenCalledTimes(2))
  })

  it('shows the normalized API error when saving contact details fails', async () => {
    mockAcademicProfile()
    vi.spyOn(academicApi, 'updateAcademicProfile').mockRejectedValue({
      code: 'API_ERROR',
      message: 'Profile update failed',
      status: 400,
    })
    renderPage()

    await screen.findByText('Ada Yılmaz')
    fireEvent.change(screen.getByLabelText('İletişim Telefonu'), { target: { value: '5551234567' } })
    fireEvent.click(screen.getByRole('button', { name: 'Değişiklikleri Kaydet' }))

    await waitFor(() =>
      expect(toast.addToast).toHaveBeenCalledWith({
        variant: 'error',
        title: 'Güncelleme Hatası',
        message: 'Profile update failed',
      }),
    )
  })
})
