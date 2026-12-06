import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastContext } from '../../../components/ui/toast-context'
import { useStudentRequiredDocumentDownload } from './useStudentRequiredDocumentDownload'

const mocks = vi.hoisted(() => ({
  downloadRequiredInternshipDocument: vi.fn(),
}))

vi.mock('../api', () => ({
  downloadRequiredInternshipDocument: mocks.downloadRequiredInternshipDocument,
}))

const mockToast = { addToast: vi.fn(), dismissToast: vi.fn() }

function TestButton() {
  const download = useStudentRequiredDocumentDownload()
  return (
    <button type="button" onClick={() => void download()}>
      Zorunlu Belge İndir
    </button>
  )
}

describe('useStudentRequiredDocumentDownload', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    mockToast.addToast.mockClear()
    mocks.downloadRequiredInternshipDocument.mockReset()
  })

  it('displays a toast notification without calling window.open when download fails', async () => {
    mocks.downloadRequiredInternshipDocument.mockRejectedValue(new Error('belge erişilemiyor'))
    const open = vi.spyOn(window, 'open').mockImplementation(() => null)
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <QueryClientProvider client={queryClient}>
        <ToastContext.Provider value={mockToast}>
          <TestButton />
        </ToastContext.Provider>
      </QueryClientProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Zorunlu Belge İndir' }))

    await waitFor(() =>
      expect(mockToast.addToast).toHaveBeenCalledWith({
        variant: 'error',
        title: 'Belge indirilemedi',
        message: 'belge erişilemiyor',
      }),
    )
    expect(open).not.toHaveBeenCalled()
  })
})
