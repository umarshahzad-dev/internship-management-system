import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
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
  beforeEach(() => {
    mocks.fetchResources.mockReset().mockResolvedValue([])
    mocks.uploadResource.mockReset().mockResolvedValue(undefined)
    mocks.deleteResource.mockReset().mockResolvedValue(undefined)
    mocks.downloadResource.mockReset()
    mocks.addToast.mockReset()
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
