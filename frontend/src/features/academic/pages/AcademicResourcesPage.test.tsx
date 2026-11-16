import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ToastContext } from '../../../components/ui/toast-context'
import { AcademicResourcesPage } from './AcademicResourcesPage'

const mocks = vi.hoisted(() => ({
  fetchResources: vi.fn(),
  uploadResource: vi.fn(),
  deleteResource: vi.fn(),
  downloadResource: vi.fn(),
  addToast: vi.fn(),
}))

vi.mock('../api', () => ({
  fetchResources: mocks.fetchResources,
  uploadResource: mocks.uploadResource,
  deleteResource: mocks.deleteResource,
  downloadResource: mocks.downloadResource,
}))

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  const rendered = render(
    <QueryClientProvider client={queryClient}>
      <ToastContext.Provider
        value={{ addToast: mocks.addToast, dismissToast: vi.fn() }}
      >
        <MemoryRouter>
          <AcademicResourcesPage />
        </MemoryRouter>
      </ToastContext.Provider>
    </QueryClientProvider>,
  )

  return { ...rendered, queryClient }
}

describe('AcademicResourcesPage', () => {
  let createObjectUrlDescriptor: PropertyDescriptor | undefined
  let revokeObjectUrlDescriptor: PropertyDescriptor | undefined

  beforeEach(() => {
    mocks.fetchResources.mockReset().mockResolvedValue([])
    mocks.uploadResource.mockReset().mockResolvedValue(undefined)
    mocks.deleteResource.mockReset().mockResolvedValue(undefined)
    mocks.downloadResource.mockReset()
    mocks.addToast.mockReset()
  })

  afterEach(() => {
    if (createObjectUrlDescriptor) {
      Object.defineProperty(window.URL, 'createObjectURL', createObjectUrlDescriptor)
    } else {
      delete (window.URL as Partial<typeof URL>).createObjectURL
    }
    if (revokeObjectUrlDescriptor) {
      Object.defineProperty(window.URL, 'revokeObjectURL', revokeObjectUrlDescriptor)
    } else {
      delete (window.URL as Partial<typeof URL>).revokeObjectURL
    }
    createObjectUrlDescriptor = undefined
    revokeObjectUrlDescriptor = undefined
    vi.restoreAllMocks()
  })

  it('downloads an academic resource as a PDF with its current name and cleans up the object URL', async () => {
    mocks.fetchResources.mockResolvedValue([
      { id: 'resource-1', title: 'Staj Kılavuzu', description: null, sizeBytes: 10 },
    ])
    mocks.downloadResource.mockResolvedValue(new Blob(['guide']))
    const createObjectURL = vi.fn(() => 'blob:academic-resource')
    const revokeObjectURL = vi.fn()
    const clickedAnchors: HTMLAnchorElement[] = []
    createObjectUrlDescriptor = Object.getOwnPropertyDescriptor(window.URL, 'createObjectURL')
    revokeObjectUrlDescriptor = Object.getOwnPropertyDescriptor(window.URL, 'revokeObjectURL')
    Object.defineProperty(window.URL, 'createObjectURL', { configurable: true, value: createObjectURL })
    Object.defineProperty(window.URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURL })
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clickedAnchors.push(this)
    })

    renderPage()
    await screen.findByText('Staj Kılavuzu')
    fireEvent.click(screen.getByRole('button', { name: 'İndir' }))

    await waitFor(() => expect(mocks.downloadResource).toHaveBeenCalledWith('resource-1'))
    expect(createObjectURL).toHaveBeenCalledWith(expect.objectContaining({ type: 'application/pdf' }))
    expect(clickedAnchors).toHaveLength(1)
    expect(clickedAnchors[0].href).toBe('blob:academic-resource')
    expect(clickedAnchors[0].getAttribute('download')).toBe('Staj Kılavuzu.pdf')
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:academic-resource')
  })

  it('preserves the academic resource download failure toast', async () => {
    mocks.fetchResources.mockResolvedValue([
      { id: 'resource-1', title: 'Staj Kılavuzu', description: null, sizeBytes: 10 },
    ])
    mocks.downloadResource.mockRejectedValue(new Error('Storage unavailable'))
    renderPage()

    await screen.findByText('Staj Kılavuzu')
    fireEvent.click(screen.getByRole('button', { name: 'İndir' }))

    await waitFor(() => {
      expect(mocks.addToast).toHaveBeenCalledWith({
        title: 'İndirme Başarısız',
        message: 'Dosya indirilirken bir hata oluştu.',
        variant: 'error',
      })
    })
  })

  it('validates an upload and preserves the trimmed multipart fields and success effects', async () => {
    const { queryClient } = renderPage()
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries')
    fireEvent.click(screen.getByRole('button', { name: 'Yeni Dosya Yükle' }))

    const dialog = screen.getByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Yüklemeyi Başlat' }))
    expect(await within(dialog).findByText('Lütfen bir doküman başlığı giriniz.')).toBeVisible()
    expect(mocks.uploadResource).not.toHaveBeenCalled()

    fireEvent.change(within(dialog).getByLabelText('Doküman Başlığı *'), {
      target: { value: '  Yaz stajı kılavuzu  ' },
    })
    fireEvent.change(within(dialog).getByLabelText('Açıklama (İsteğe Bağlı)'), {
      target: { value: '  Öğrenci kılavuzu  ' },
    })
    const fileInput = dialog.querySelector('input[type="file"]')
    expect(fileInput).not.toBeNull()
    fireEvent.change(fileInput as HTMLInputElement, {
      target: { files: [new File(['guide'], 'guide.pdf', { type: 'application/pdf' })] },
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Yüklemeyi Başlat' }))

    await waitFor(() => expect(mocks.uploadResource).toHaveBeenCalledTimes(1))
    const formData = mocks.uploadResource.mock.calls[0][0] as FormData
    expect(formData.get('title')).toBe('Yaz stajı kılavuzu')
    expect(formData.get('description')).toBe('Öğrenci kılavuzu')
    expect(formData.get('file')).toBeInstanceOf(File)
    expect(mocks.addToast).toHaveBeenCalledWith({
      title: 'Dosya Yüklendi',
      message: 'Yardımcı kaynak başarıyla eklendi.',
      variant: 'success',
    })
    await waitFor(() =>
      expect(invalidateQueries).toHaveBeenCalledWith({
        queryKey: ['academic', 'resources'],
      }),
    )
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('shows existing resource details and confirms before requesting deletion', async () => {
    mocks.fetchResources.mockResolvedValue([
      {
        id: 'resource-1',
        title: 'Staj Kılavuzu',
        description: 'Öğrenci için yardımcı doküman',
        sizeBytes: 1024 * 1024,
      },
    ])
    const { queryClient } = renderPage()
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries')

    expect(await screen.findByText('Staj Kılavuzu')).toBeVisible()
    expect(screen.getByText('Öğrenci için yardımcı doküman')).toBeVisible()
    expect(screen.getByText('1 MB')).toBeVisible()
    const resourceCard = screen.getByText('Staj Kılavuzu').closest('div.flex.flex-col')
    fireEvent.click(within(resourceCard as HTMLElement).getAllByRole('button')[0])

    expect(screen.getByRole('heading', { name: 'Dokümanı Sil' })).toBeVisible()
    expect(mocks.deleteResource).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Evet, Sil' }))

    await waitFor(() => expect(mocks.deleteResource.mock.calls[0]?.[0]).toBe('resource-1'))
    await waitFor(() =>
      expect(invalidateQueries).toHaveBeenCalledWith({
        queryKey: ['academic', 'resources'],
      }),
    )
  })
})
