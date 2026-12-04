import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastContext } from '../../../components/ui/toast-context'
import { api } from '../../../lib/api'
import { AdminCrudToolbar } from '../components/AdminCrudToolbar'
import { AdminCrudPage } from './AdminCrudPages'

const downloadMocks = vi.hoisted(() => ({ downloadBlob: vi.fn() }))
vi.mock('../../../lib/download-blob', () => ({ downloadBlob: downloadMocks.downloadBlob }))

const mockToast = {
  addToast: vi.fn(() => 1),
  dismissToast: vi.fn(),
}

function renderAdminCrudPage(domain: 'companies' | 'document-types' | 'calendars' | 'holidays') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  const view = render(
    <QueryClientProvider client={queryClient}>
      <ToastContext.Provider value={mockToast}>
        <MemoryRouter>
          <AdminCrudPage domain={domain} />
        </MemoryRouter>
      </ToastContext.Provider>
    </QueryClientProvider>,
  )
  return { ...view, queryClient }
}

describe('AdminCrudPage form', () => {
  afterEach(() => vi.restoreAllMocks())

  it('preserves document type fields, number input, and unchecked required flag', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: { items: [], total: 0 } } as never)

    renderAdminCrudPage('document-types')
    fireEvent.click(await screen.findByRole('button', { name: 'Yeni kayıt ekle' }))

    expect(screen.getByLabelText('Belge adı')).toHaveValue('')
    expect(screen.getByLabelText('Kaynak')).toHaveValue('')
    expect(screen.getByLabelText('Maksimum boyut')).toHaveAttribute('type', 'number')
    expect(screen.getByLabelText('Zorunlu')).not.toBeChecked()
  })

  it('preserves document type payload cleanup and field conversion on save', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: { items: [], total: 0 } } as never)
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)

    renderAdminCrudPage('document-types')
    fireEvent.click(await screen.findByRole('button', { name: 'Yeni kayıt ekle' }))
    fireEvent.change(screen.getByLabelText('Belge adı'), { target: { value: 'Transcript' } })
    fireEvent.change(screen.getByLabelText('Kaynak'), { target: { value: 'EXTERNAL_UPLOAD' } })
    fireEvent.change(screen.getByLabelText('Açıklama'), { target: { value: '   ' } })
    fireEvent.change(screen.getByLabelText('Dosya türleri'), { target: { value: '.pdf, image/png, , .jpg' } })
    fireEvent.change(screen.getByLabelText('Maksimum boyut'), { target: { value: '2048' } })
    fireEvent.click(screen.getByLabelText('Zorunlu'))
    fireEvent.click(screen.getByRole('button', { name: 'Kaydet' }))

    await waitFor(() => {
      expect(post).toHaveBeenCalledWith('/document-types', {
        name: 'Transcript',
        source: 'EXTERNAL_UPLOAD',
        allowedFileTypes: ['.pdf', 'image/png', '.jpg'],
        maxFileSize: 2048,
        isRequired: true,
      })
    })
  })

  it('preserves academic calendar date field types and empty defaults', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: { items: [], total: 0 } } as never)

    renderAdminCrudPage('calendars')
    fireEvent.click(await screen.findByRole('button', { name: 'Yeni kayıt ekle' }))

    expect(screen.getByLabelText('Dönem')).toHaveValue('')
    expect(screen.getByLabelText('Başvuru başlangıcı')).toHaveAttribute('type', 'date')
    expect(screen.getByLabelText('Başvuru bitişi')).toHaveAttribute('type', 'date')
    expect(screen.getByLabelText('Staj başlangıcı')).toHaveAttribute('type', 'date')
    expect(screen.getByLabelText('Staj bitişi')).toHaveAttribute('type', 'date')
  })

  it('preserves required company fields and optional field defaults', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: { items: [], total: 0 } } as never)

    renderAdminCrudPage('companies')
    fireEvent.click(await screen.findByRole('button', { name: 'Yeni kayıt ekle' }))

    expect(screen.getByLabelText('Firma adı')).toHaveValue('')
    expect(screen.getByLabelText('Vergi numarası')).toHaveValue('')
    expect(screen.getByLabelText('SGK numarası (İsteğe bağlı)')).toHaveValue('')
    expect(screen.getByLabelText('İrtibat e-postası')).toHaveValue('')
  })

  it('preserves company edit payload, success notification, cache refresh, and modal close', async () => {
    mockToast.addToast.mockClear()
    vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        items: [{ id: 'company-1', name: 'Original Company', taxNumber: '0123456789', city: 'Ankara' }],
        total: 1,
      },
    } as never)
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: {} } as never)

    const { queryClient } = renderAdminCrudPage('companies')
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries')
    fireEvent.click(await screen.findByRole('button', { name: 'Düzenle' }))
    fireEvent.change(screen.getByLabelText('Firma adı'), { target: { value: 'Updated Company' } })
    fireEvent.click(screen.getByRole('button', { name: 'Kaydet' }))

    await waitFor(() => expect(patch).toHaveBeenCalledWith('/companies/company-1', {
      name: 'Updated Company',
      taxNumber: '0123456789',
      city: 'Ankara',
    }))
    await waitFor(() => expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['companies'] }))
    expect(mockToast.addToast).toHaveBeenCalledWith({
      variant: 'success',
      title: 'Başarılı',
      message: 'Kayıt başarıyla kaydedildi.',
    })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('preserves company-only list filters and reports selected filter values', async () => {
    const onFilterChange = vi.fn()
    const props = {
      showCompanyFilters: true,
      search: '',
      city: '',
      industry: '',
      isVerified: '',
      cities: ['Ankara'],
      industries: ['Technology'],
      onSearchChange: vi.fn(),
      onFilterChange,
    }
    const { unmount } = render(<AdminCrudToolbar {...props} />)

    fireEvent.change(screen.getByLabelText('Şehir'), { target: { value: 'Ankara' } })
    expect(onFilterChange).toHaveBeenCalledWith('city', 'Ankara')
    expect(screen.getByLabelText('Sektör')).toBeInTheDocument()
    expect(screen.getByLabelText('Doğrulama')).toBeInTheDocument()

    unmount()
    render(<AdminCrudToolbar {...props} showCompanyFilters={false} />)
    expect(screen.queryByLabelText('Şehir')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Sektör')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Doğrulama')).not.toBeInTheDocument()
  })

  it('preserves company verification confirmation and endpoint', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        items: [{ id: 'company-1', name: 'Test Company', taxNumber: '123', isVerified: false, isActive: true }],
        total: 1,
      },
    } as never)
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)

    renderAdminCrudPage('companies')
    fireEvent.click(await screen.findByRole('button', { name: 'Doğrula' }))

    expect(screen.getByRole('heading', { name: 'Firma doğrulama' })).toBeInTheDocument()
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Doğrula' }))

    await waitFor(() => expect(post).toHaveBeenCalledWith('/companies/company-1/verify'))
  })

  it('preserves company activation and deactivation endpoints and success effects', async () => {
    mockToast.addToast.mockClear()
    vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        items: [
          { id: 'inactive-company', name: 'Inactive Company', taxNumber: '123', isActive: false },
          { id: 'active-company', name: 'Active Company', taxNumber: '456', isActive: true },
        ],
        total: 2,
      },
    } as never)
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)

    const { queryClient } = renderAdminCrudPage('companies')
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries')

    fireEvent.click(await screen.findByRole('button', { name: 'Aktifleştir' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Aktifleştir' }))
    await waitFor(() => expect(post).toHaveBeenCalledWith('/companies/inactive-company/activate'))
    await waitFor(() => expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['companies'] }))
    expect(mockToast.addToast).toHaveBeenCalledWith({
      variant: 'success',
      title: 'Başarılı',
      message: 'Firma aktifleştirildi.',
    })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Pasifleştir' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Pasifleştir' }))
    await waitFor(() => expect(post).toHaveBeenCalledWith('/companies/active-company/deactivate'))
    await waitFor(() => expect(invalidateQueries).toHaveBeenCalledTimes(2))
    expect(mockToast.addToast).toHaveBeenLastCalledWith({
      variant: 'success',
      title: 'Başarılı',
      message: 'Firma pasifleştirildi.',
    })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('preserves the catalog delete confirmation without issuing a mutation', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: { items: [{ id: 'type-1', name: 'Transcript', source: 'student' }], total: 1 },
    } as never)
    const post = vi.spyOn(api, 'post')
    const patch = vi.spyOn(api, 'patch')
    const remove = vi.spyOn(api, 'delete')

    renderAdminCrudPage('document-types')
    fireEvent.click(await screen.findByRole('button', { name: 'Sil' }))
    expect(screen.getByRole('heading', { name: 'Kaydı sil' })).toBeInTheDocument()
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Sil' }))

    expect(post).not.toHaveBeenCalled()
    expect(patch).not.toHaveBeenCalled()
    expect(remove).not.toHaveBeenCalled()
  })

  it('preserves CSV extension and 5 MB validation', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: { items: [], total: 0 } } as never)

    renderAdminCrudPage('companies')
    fireEvent.click(await screen.findByRole('button', { name: 'CSV İçe Aktar' }))
    const fileInput = screen.getByLabelText('CSV dosyası')

    fireEvent.change(fileInput, { target: { files: [new File(['data'], 'companies.txt')] } })
    expect(screen.getByText('Sadece CSV dosyaları kabul edilir.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'İçe aktar' })).toBeDisabled()

    const largeFile = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'companies.csv')
    fireEvent.change(fileInput, { target: { files: [largeFile] } })
    expect(screen.getByText('CSV dosyası 5 MB sınırını aşamaz.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'İçe aktar' })).toBeDisabled()
  })

  it('preserves the company CSV upload endpoint and selected file', async () => {
    mockToast.addToast.mockClear()
    vi.spyOn(api, 'get').mockResolvedValue({ data: { items: [], total: 0 } } as never)
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)
    const file = new File(['name,taxNumber\nExample,123'], 'companies.csv', { type: 'text/csv' })

    const { queryClient } = renderAdminCrudPage('companies')
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries')
    fireEvent.click(await screen.findByRole('button', { name: 'CSV İçe Aktar' }))
    fireEvent.change(screen.getByLabelText('CSV dosyası'), { target: { files: [file] } })
    expect(screen.getAllByText('companies.csv')).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: 'İçe aktar' }))

    await waitFor(() => expect(post).toHaveBeenCalledWith('/companies/import', expect.any(FormData)))
    const payload = post.mock.calls[0][1] as FormData
    expect(payload.get('file')).toBe(file)
    await waitFor(() => expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['companies'] }))
    expect(mockToast.addToast).toHaveBeenCalledWith({
      variant: 'success',
      title: 'Başarılı',
      message: 'CSV içe aktarma tamamlandı.',
    })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('downloads the company CSV template with its established filename', async () => {
    const template = new Blob(['name,taxNumber'])
    const get = vi.spyOn(api, 'get').mockResolvedValue({ data: template } as never)

    renderAdminCrudPage('companies')
    fireEvent.click(await screen.findByRole('button', { name: 'CSV İçe Aktar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Şablonu İndir' }))

    await waitFor(() => expect(get).toHaveBeenCalledWith('/companies/template-csv', { responseType: 'blob' }))
    await waitFor(() => expect(downloadMocks.downloadBlob).toHaveBeenCalledWith(template, 'firma_sablonu.csv'))
  })

  it('populates city and industry filter dropdowns from server facets beyond the current page', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        items: [{ id: 'company-1', name: 'Konya Soft', taxNumber: '123', city: 'Konya', industry: 'Software' }],
        total: 35,
        page: 1,
        pageSize: 20,
        facets: {
          cities: ['Ankara', 'İstanbul', 'Konya'],
          industries: ['Defense', 'Energy', 'Software'],
        },
      },
    } as never)

    renderAdminCrudPage('companies')

    expect(await screen.findByRole('option', { name: 'İstanbul' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Ankara' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Defense' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Energy' })).toBeInTheDocument()
  })
})
