import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastContext } from '../../../components/ui/toast-context'
import { api } from '../../../lib/api'
import { AuthProvider } from '../../auth/auth-context'
import type { UserProfile } from '../../auth/auth.types'
import { AdminDepartmentProvider } from '../../departments/department-context'
import { AdminOperationsPage } from './AdminOperationsPage'

const downloadMocks = vi.hoisted(() => ({ downloadBlob: vi.fn() }))
vi.mock('../../../lib/download-blob', () => ({ downloadBlob: downloadMocks.downloadBlob }))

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

  const rendered = render(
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

  return { ...rendered, queryClient }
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

  it('switches from student-only fields to optional identity input for another role', async () => {
    vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/users') return { data: { items: [], total: 0, page: 1, pageSize: 20 } } as never
      if (url === '/departments') return { data: { items: [], total: 0, page: 1, pageSize: 100 } } as never
      return { data: {} } as never
    })

    renderAdminOperationsPage('users')
    fireEvent.click(await screen.findByRole('button', { name: 'Yeni Kullanıcı Ekle' }))
    fireEvent.change(screen.getAllByLabelText('Rol')[1], { target: { value: 'ACADEMIC' } })

    expect(screen.queryByLabelText('Öğrenci numarası')).not.toBeInTheDocument()
    expect(screen.getByLabelText('T.C. Kimlik Numarası (İsteğe bağlı)')).toBeVisible()
    expect(screen.getByLabelText('Bölüm *')).toBeVisible()
  })

  it('locks email and self-active controls while keeping tcKimlik editable when editing the signed-in admin', async () => {
    vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/users') {
        return {
          data: {
            items: [
              {
                id: 'admin-1',
                firstName: 'Ada',
                lastName: 'Yılmaz',
                email: 'admin@example.test',
                role: 'ADMIN',
                tcKimlik: '12345678910',
                isActive: true,
              },
            ],
            total: 1,
            page: 1,
            pageSize: 20,
          },
        } as never
      }
      if (url === '/users/admin-1') {
        return { data: { id: 'admin-1', tcKimlik: '12345678910' } } as never
      }
      if (url === '/departments') {
        return { data: { items: [], total: 0, page: 1, pageSize: 100 } } as never
      }
      return { data: {} } as never
    })

    renderAdminOperationsPage('users')
    const selfRow = await screen.findByRole('row', { name: /Ada Yılmaz/ })
    fireEvent.click(within(selfRow).getByRole('button', { name: 'Düzenle' }))

    expect(await screen.findByRole('heading', { name: 'Kaydı düzenle' })).toBeVisible()
    expect(screen.getByLabelText('E-posta')).toBeDisabled()
    expect(
      screen.getByLabelText('T.C. Kimlik Numarası (İsteğe bağlı)'),
    ).toBeEnabled()
    expect(screen.getByLabelText('Aktif kullanıcı')).toBeDisabled()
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

  it('preserves department creation payload, success effects, and modal close', async () => {
    mockToast.addToast.mockClear()
    vi.spyOn(api, 'get').mockResolvedValue({
      data: { items: [], total: 0, page: 1, pageSize: 20 },
    } as never)
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)

    const { queryClient } = renderAdminOperationsPage('departments')
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries')
    fireEvent.click(await screen.findByRole('button', { name: 'Yeni Bölüm Ekle' }))
    fireEvent.change(screen.getByLabelText('Fakülte Seçiniz'), {
      target: { value: 'Bilgisayar ve Bilişim Bilimleri Fakültesi' },
    })
    fireEvent.change(screen.getByLabelText('Bölüm Seçiniz'), {
      target: { value: 'Bilgisayar Mühendisliği' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Kaydet' }))

    await waitFor(() =>
      expect(post).toHaveBeenCalledWith('/departments', {
        name: 'Bilgisayar Mühendisliği',
        facultyName: 'Bilgisayar ve Bilişim Bilimleri Fakültesi',
        minInternshipDays: 20,
        maxInternshipDays: 60,
      }),
    )
    await waitFor(() => expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['departments'] }))
    expect(mockToast.addToast).toHaveBeenCalledWith({
      variant: 'success',
      title: 'Kayıt başarıyla kaydedildi',
    })
    expect(screen.queryByRole('heading', { name: 'Yeni Bölüm Ekle' })).not.toBeInTheDocument()
  })

  it('preserves academic user creation payload and optional identity normalization', async () => {
    mockToast.addToast.mockClear()
    vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/users') return { data: { items: [], total: 0, page: 1, pageSize: 20 } } as never
      if (url === '/departments') {
        return { data: { items: [{ id: 'department-1', name: 'Bilgisayar Mühendisliği' }], total: 1, page: 1, pageSize: 100 } } as never
      }
      return { data: {} } as never
    })
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)

    renderAdminOperationsPage('users')
    fireEvent.click(await screen.findByRole('button', { name: 'Yeni Kullanıcı Ekle' }))
    fireEvent.change(screen.getByLabelText('Ad'), { target: { value: 'Ada' } })
    fireEvent.change(screen.getByLabelText('Soyad'), { target: { value: 'Lovelace' } })
    fireEvent.change(screen.getByLabelText('E-posta'), { target: { value: 'ada@example.test' } })
    fireEvent.change(screen.getAllByLabelText('Rol')[1], { target: { value: 'ACADEMIC' } })
    fireEvent.click(screen.getByRole('button', { name: 'Bölüm *' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Bilgisayar Mühendisliği' }))
    fireEvent.change(screen.getByLabelText('T.C. Kimlik Numarası (İsteğe bağlı)'), {
      target: { value: ' 10000000146 ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Kaydet' }))

    await waitFor(() =>
      expect(post).toHaveBeenCalledWith('/users', {
        email: 'ada@example.test',
        role: 'ACADEMIC',
        firstName: 'Ada',
        lastName: 'Lovelace',
        studentNumber: undefined,
        departmentId: 'department-1',
        tcKimlik: '10000000146',
      }),
    )
    expect(mockToast.addToast).toHaveBeenCalledWith({
      variant: 'success',
      title: 'Kayıt başarıyla kaydedildi',
    })
    expect(screen.queryByRole('heading', { name: 'Yeni Kullanıcı Ekle' })).not.toBeInTheDocument()
  })

  it('preserves user update payload, success notification, and cache invalidation', async () => {
    mockToast.addToast.mockClear()
    vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/users') {
        return {
          data: {
            items: [{
              id: 'user-1',
              email: 'ada@example.test',
              role: 'ACADEMIC',
              firstName: 'Ada',
              lastName: 'Byron',
              departmentId: 'department-1',
              isActive: true,
            }],
            total: 1,
            page: 1,
            pageSize: 20,
          },
        } as never
      }
      if (url === '/departments') {
        return { data: { items: [{ id: 'department-1', name: 'Bilgisayar Mühendisliği' }], total: 1, page: 1, pageSize: 100 } } as never
      }
      if (url === '/users/user-1') return { data: { tcKimlik: '10000000146' } } as never
      return { data: {} } as never
    })
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: {} } as never)

    const { queryClient } = renderAdminOperationsPage('users')
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries')
    const row = await screen.findByRole('row', { name: /Ada Byron/ })
    fireEvent.click(within(row).getByRole('button', { name: 'Düzenle' }))
    expect(await screen.findByDisplayValue('10000000146')).toBeVisible()
    fireEvent.change(screen.getByLabelText('Ad'), { target: { value: 'Ada Lovelace' } })
    fireEvent.click(screen.getByRole('button', { name: 'Kaydet' }))

    await waitFor(() =>
      expect(patch).toHaveBeenCalledWith('/users/user-1', {
        firstName: 'Ada Lovelace',
        lastName: 'Byron',
        role: 'ACADEMIC',
        isActive: true,
        studentNumber: null,
        departmentId: 'department-1',
        tcKimlik: '10000000146',
      }),
    )
    await waitFor(() => expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['users'] }))
    expect(mockToast.addToast).toHaveBeenCalledWith({
      variant: 'success',
      title: 'Kayıt başarıyla kaydedildi',
    })
    expect(screen.queryByRole('heading', { name: 'Kaydı düzenle' })).not.toBeInTheDocument()
  })

  it('preserves user table values and prevents the current admin from changing their own active status', async () => {
    vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/users') {
        return {
          data: {
            items: [
              { id: 'admin-1', firstName: 'Ada', lastName: 'Yılmaz', email: 'admin@example.test', role: 'ADMIN', isActive: true },
              { id: 'student-1', firstName: 'Deniz', lastName: 'Kaya', email: 'deniz@example.test', role: 'STUDENT', isActive: true, departmentId: 'department-1' },
            ],
            total: 2,
            page: 1,
            pageSize: 20,
          },
        } as never
      }
      if (url === '/departments') {
        return { data: { items: [{ id: 'department-1', name: 'Bilgisayar Mühendisliği' }], total: 1, page: 1, pageSize: 100 } } as never
      }
      return { data: {} } as never
    })

    renderAdminOperationsPage('users')

    const selfRow = await screen.findByRole('row', { name: /Ada Yılmaz/ })
    const studentRow = screen.getByRole('row', { name: /Deniz Kaya/ })
    expect(within(selfRow).getByText('Yönetici')).toBeVisible()
    expect(within(selfRow).getByText('—')).toBeVisible()
    expect(within(selfRow).getAllByRole('button', { name: 'Düzenle' })).toHaveLength(1)
    expect(within(selfRow).queryByRole('button', { name: /Pasife Al|Aktifleştir/ })).not.toBeInTheDocument()
    expect(within(studentRow).getByText('Öğrenci')).toBeVisible()
    expect(within(studentRow).getByText('Bilgisayar Mühendisliği')).toBeVisible()
    expect(within(studentRow).getByRole('button', { name: 'Pasife Al' })).toBeVisible()
  })

  it('preserves department day-range display and delete confirmation text', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        items: [{ id: 'department-1', name: 'Bilgisayar Mühendisliği', facultyName: 'Mühendislik ve Doğa Bilimleri Fakültesi', minInternshipDays: 20, maxInternshipDays: 60 }],
        total: 1,
        page: 1,
        pageSize: 20,
      },
    } as never)

    renderAdminOperationsPage('departments')

    const departmentRow = await screen.findByRole('row', { name: /Bilgisayar Mühendisliği/ })
    expect(within(departmentRow).getByText('20 – 60 gün')).toBeVisible()
    fireEvent.click(within(departmentRow).getByRole('button', { name: 'Sil' }))

    expect(screen.getByRole('heading', { name: 'Bölümü Sil' })).toBeVisible()
    expect(screen.getByText(/Bölüme atanmış kullanıcı veya staj varsa işlem engellenecektir/)).toBeVisible()
  })

  it('preserves department deletion request, success effects, and confirmation close', async () => {
    mockToast.addToast.mockClear()
    vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        items: [{ id: 'department-1', name: 'Bilgisayar Mühendisliği' }],
        total: 1,
        page: 1,
        pageSize: 20,
      },
    } as never)
    const remove = vi.spyOn(api, 'delete').mockResolvedValue({ data: {} } as never)

    const { queryClient } = renderAdminOperationsPage('departments')
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries')
    const departmentRow = await screen.findByRole('row', { name: /Bilgisayar Mühendisliği/ })
    fireEvent.click(within(departmentRow).getByRole('button', { name: 'Sil' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Sil' }))

    await waitFor(() => expect(remove).toHaveBeenCalledWith('/departments/department-1'))
    await waitFor(() => expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['departments'] }))
    expect(mockToast.addToast).toHaveBeenCalledWith({
      variant: 'success',
      title: 'Bölüm silindi',
      message: 'Bölüm başarıyla silindi.',
    })
    expect(screen.queryByRole('heading', { name: 'Bölümü Sil' })).not.toBeInTheDocument()
  })

  it('preserves user active-status request, success effects, and the self-change guard', async () => {
    mockToast.addToast.mockClear()
    vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/users') {
        return {
          data: {
            items: [
              { id: 'admin-1', firstName: 'Ada', lastName: 'Yılmaz', email: 'admin@example.test', role: 'ADMIN', isActive: true },
              { id: 'student-1', firstName: 'Deniz', lastName: 'Kaya', email: 'deniz@example.test', role: 'STUDENT', isActive: true },
            ],
            total: 2,
            page: 1,
            pageSize: 20,
          },
        } as never
      }
      if (url === '/departments') return { data: { items: [], total: 0, page: 1, pageSize: 100 } } as never
      return { data: {} } as never
    })
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: {} } as never)

    const { queryClient } = renderAdminOperationsPage('users')
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries')
    const selfRow = await screen.findByRole('row', { name: /Ada Yılmaz/ })
    expect(within(selfRow).queryByRole('button', { name: /Pasife Al|Aktifleştir/ })).not.toBeInTheDocument()

    const studentRow = screen.getByRole('row', { name: /Deniz Kaya/ })
    fireEvent.click(within(studentRow).getByRole('button', { name: 'Pasife Al' }))

    await waitFor(() => expect(patch).toHaveBeenCalledWith('/users/student-1', { isActive: false }))
    await waitFor(() => expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['users'] }))
    expect(mockToast.addToast).toHaveBeenCalledWith({
      variant: 'success',
      title: 'Kullanıcı pasife alındı',
    })
  })

  it('preserves user CSV file validation and upload endpoint', async () => {
    vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/users') return { data: { items: [], total: 0, page: 1, pageSize: 20 } } as never
      if (url === '/departments') return { data: { items: [], total: 0, page: 1, pageSize: 100 } } as never
      return { data: {} } as never
    })
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)

    renderAdminOperationsPage('users')
    fireEvent.click(await screen.findByRole('button', { name: 'CSV İçe Aktar' }))
    const fileInput = screen.getByLabelText('CSV dosyası')

    fireEvent.change(fileInput, { target: { files: [new File(['data'], 'users.txt')] } })
    expect(screen.getByText('Sadece CSV dosyaları kabul edilir.')).toBeVisible()
    expect(screen.getByRole('button', { name: 'İçe aktar' })).toBeDisabled()

    const file = new File(['email,role\nstudent@example.test,STUDENT'], 'users.csv', { type: 'text/csv' })
    fireEvent.change(fileInput, { target: { files: [file] } })
    expect(screen.getAllByText('users.csv')).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: 'İçe aktar' }))

    await waitFor(() => expect(post).toHaveBeenCalledWith('/users/import', expect.any(FormData)))
    const payload = post.mock.calls[0][1] as FormData
    expect(payload.get('file')).toBe(file)
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'CSV İçe Aktar' })).not.toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: 'CSV İçe Aktar' }))
    expect(screen.queryByText('users.csv')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'İçe aktar' })).toBeDisabled()
  })

  it('rejects CSV files larger than 5 MB before making an upload request', async () => {
    const post = vi.spyOn(api, 'post')
    vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/users') return { data: { items: [], total: 0, page: 1, pageSize: 20 } } as never
      if (url === '/departments') return { data: { items: [], total: 0, page: 1, pageSize: 100 } } as never
      return { data: {} } as never
    })

    renderAdminOperationsPage('users')
    fireEvent.click(await screen.findByRole('button', { name: 'CSV İçe Aktar' }))
    fireEvent.change(screen.getByLabelText('CSV dosyası'), {
      target: { files: [new File(['x'.repeat(5 * 1024 * 1024 + 1)], 'large.csv')] },
    })

    expect(screen.getByText('CSV dosyası 5 MB sınırını aşamaz.')).toBeVisible()
    expect(screen.getByRole('button', { name: 'İçe aktar' })).toBeDisabled()
    expect(post).not.toHaveBeenCalled()
  })

  it('downloads the existing CSV template with its established filename', async () => {
    const template = new Blob(['email,role'])
    const get = vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/users') return { data: { items: [], total: 0, page: 1, pageSize: 20 } } as never
      if (url === '/departments') return { data: { items: [], total: 0, page: 1, pageSize: 100 } } as never
      if (url === '/users/template-csv') return { data: template } as never
      return { data: {} } as never
    })

    renderAdminOperationsPage('users')
    fireEvent.click(await screen.findByRole('button', { name: 'CSV İçe Aktar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Şablonu İndir' }))

    await waitFor(() => expect(get).toHaveBeenCalledWith('/users/template-csv', { responseType: 'blob' }))
    await waitFor(() => expect(downloadMocks.downloadBlob).toHaveBeenCalledWith(template, 'kullanici_sablonu.csv'))
  })

})
