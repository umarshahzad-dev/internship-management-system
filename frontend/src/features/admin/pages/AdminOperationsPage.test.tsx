import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastContext } from '../../../components/ui/toast-context'
import { api } from '../../../lib/api'
import { AuthProvider } from '../../auth/auth-context'
import type { UserProfile } from '../../auth/auth.types'
import { AdminDepartmentProvider } from '../../departments/department-context'
import { AdminOperationsPage } from './AdminOperationsPage'

const mockToast = {
  addToast: vi.fn(() => 1),
  dismissToast: vi.fn(),
}

const mockAdminUser: UserProfile = {
  id: 'admin-1',
  email: 'admin@example.test',
  firstName: 'Ada',
  lastName: 'Yılmaz',
  role: 'ADMIN',
  departmentId: null,
  profilePhotoPath: null,
}

function renderAdminOperationsPage(mode: 'users' | 'departments') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <AdminDepartmentProvider queryClient={queryClient}>
        <AuthProvider initialUser={mockAdminUser} restoreSession={false}>
          <ToastContext.Provider value={mockToast}>
            <MemoryRouter>
              <AdminOperationsPage mode={mode} />
            </MemoryRouter>
          </ToastContext.Provider>
        </AuthProvider>
      </AdminDepartmentProvider>
    </QueryClientProvider>,
  )
}

describe('AdminOperationsPage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('preserves the student create form fields and current defaults', async () => {
    vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/users') return { data: { items: [], total: 0, page: 1, pageSize: 20 } } as never
      if (url === '/departments') return { data: { items: [{ id: 'department-1', name: 'Bilgisayar Mühendisliği' }], total: 1, page: 1, pageSize: 100 } } as never
      return { data: {} } as never
    })

    renderAdminOperationsPage('users')
    fireEvent.click(await screen.findByRole('button', { name: 'Yeni Kullanıcı Ekle' }))

    expect(screen.getByRole('heading', { name: 'Yeni Kullanıcı Ekle' })).toBeVisible()
    expect(screen.getByLabelText('Ad')).toHaveValue('')
    expect(screen.getByLabelText('Soyad')).toHaveValue('')
    expect(screen.getByLabelText('E-posta')).toHaveValue('')
    expect(screen.getAllByLabelText('Rol')[1]).toHaveValue('STUDENT')
    expect(screen.getByLabelText('Bölüm *')).toBeVisible()
    expect(screen.getByLabelText('Öğrenci numarası')).toHaveValue('')
    expect(screen.getByLabelText('T.C. Kimlik Numarası')).toHaveValue('')
  })

  it('preserves the department create form fields and initial options', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: { items: [], total: 0, page: 1, pageSize: 20 },
    } as never)

    renderAdminOperationsPage('departments')
    fireEvent.click(await screen.findByRole('button', { name: 'Yeni Bölüm Ekle' }))

    expect(screen.getByRole('heading', { name: 'Yeni Bölüm Ekle' })).toBeVisible()
    expect(screen.getByLabelText('Fakülte Seçiniz')).toHaveValue('')
    expect(screen.getByLabelText('Bölüm adı')).toHaveValue('')
    expect(screen.getByLabelText('Asgari Staj Günü')).toHaveValue(20)
    expect(screen.getByLabelText('Azami Staj Günü')).toHaveValue(60)
    expect(screen.queryByLabelText('E-posta')).not.toBeInTheDocument()
  })
})
