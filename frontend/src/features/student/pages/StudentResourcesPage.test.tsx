import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastContext } from '../../../components/ui/toast-context'
import { api } from '../../../lib/api'
import { StudentResourcesPage } from './StudentResourcesPage'

const mockToast = { addToast: vi.fn(), dismissToast: vi.fn() }

const resource = {
  id: 'resource-1',
  title: 'Student Handbook',
  description: 'Internship guidance',
  filePath: 'resources/handbook.pdf',
  fileSize: 1024,
  createdAt: '2026-01-01T00:00:00.000Z',
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <ToastContext.Provider value={mockToast}>
        <MemoryRouter>
          <StudentResourcesPage />
        </MemoryRouter>
      </ToastContext.Provider>
    </QueryClientProvider>,
  )
}

describe('StudentResourcesPage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    mockToast.addToast.mockClear()
  })

  it.each([
    ['sizeBytes', '2048', '2 KB'],
    ['size', 3072, '3 KB'],
  ] as const)('renders the existing %s file-size fallback', async (field, value, expected) => {
    const legacyResource = {
      ...resource,
      fileSize: undefined,
      [field]: value,
    }
    vi.spyOn(api, 'get').mockResolvedValue({ data: [legacyResource] } as never)

    renderPage()

    expect(
      await screen.findByText((_, element) =>
        element?.tagName === 'SPAN' && element.textContent?.includes(expected) === true,
      ),
    ).toBeInTheDocument()
  })

  it('downloads the resource Blob with its existing title-based PDF filename', async () => {
    const documentBlob = new Blob(['handbook'], { type: 'application/pdf' })
    const get = vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/student/resources') return { data: [resource] } as never
      if (url === '/student/resources/resource-1/download') return { data: documentBlob } as never
      return { data: [] } as never
    })
    const createObjectUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:student-resource')
    const revokeObjectUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
    let clickedFilename = ''
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clickedFilename = this.download
    })

    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'İndir' }))

    await waitFor(() =>
      expect(get).toHaveBeenCalledWith('/student/resources/resource-1/download', {
        responseType: 'blob',
      }),
    )
    expect(createObjectUrl).toHaveBeenCalledWith(expect.any(Blob))
    expect(clickedFilename).toBe('Student Handbook.pdf')
    expect(click).toHaveBeenCalledOnce()
    expect(revokeObjectUrl).toHaveBeenCalledWith('blob:student-resource')
  })

  it('shows an error toast without opening a fallback tab when Blob download fails', async () => {
    const get = vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/student/resources') return { data: [resource] } as never
      if (url === '/student/resources/resource-1/download') throw new Error('download unavailable')
      return { data: [] } as never
    })
    const open = vi.spyOn(window, 'open').mockImplementation(() => null)

    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'İndir' }))

    await waitFor(() =>
      expect(get).toHaveBeenCalledWith('/student/resources/resource-1/download', {
        responseType: 'blob',
      }),
    )
    expect(mockToast.addToast).toHaveBeenCalledWith({
      variant: 'error',
      title: 'Kaynak indirilemedi',
      message: 'download unavailable',
    })
    expect(open).not.toHaveBeenCalled()
  })
})
