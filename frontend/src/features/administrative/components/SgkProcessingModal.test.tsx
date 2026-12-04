import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastContext } from '../../../components/ui/toast-context'
import { SgkProcessingModal } from './SgkProcessingModal'

const mocks = vi.hoisted(() => ({
  completeSgkProcessing: vi.fn(),
}))

vi.mock('../../sgk', () => ({
  completeSgkProcessing: mocks.completeSgkProcessing,
}))

const mockToast = {
  addToast: vi.fn(() => 1),
  dismissToast: vi.fn(),
}

const row = {
  id: 'sgk-1',
  internshipId: 'internship-1',
  studentName: 'Ada Student',
  studentNumber: '2026001',
  companyName: 'Example Ltd',
  taxNumber: '1234567890',
  startDate: '2026-06-01',
  endDate: '2026-07-01',
}

function renderModal(onSuccess = vi.fn().mockResolvedValue(undefined), onClose = vi.fn()) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <ToastContext.Provider value={mockToast}>
        <SgkProcessingModal open row={row} onClose={onClose} onSuccess={onSuccess} />
      </ToastContext.Provider>
    </QueryClientProvider>,
  )
  return { onSuccess, onClose }
}

describe('SgkProcessingModal', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('completes SGK atomically in one request without an attached PDF', async () => {
    mocks.completeSgkProcessing.mockResolvedValue({ data: {} })
    const { onSuccess, onClose } = renderModal()

    fireEvent.click(screen.getByRole('button', { name: 'İşlemi Tamamla' }))

    await waitFor(() => expect(mocks.completeSgkProcessing).toHaveBeenCalledWith('sgk-1', null))
    expect(mockToast.addToast).toHaveBeenCalledWith({
      variant: 'success',
      title: 'SGK kaydı başarıyla tamamlandı',
    })
    expect(onSuccess).toHaveBeenCalledOnce()
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('completes SGK atomically in one request with a selected PDF document', async () => {
    mocks.completeSgkProcessing.mockResolvedValue({ data: {} })
    const file = new File(['pdf'], 'sgk.pdf', { type: 'application/pdf' })
    renderModal()

    fireEvent.change(screen.getByLabelText('İşe Giriş Bildirgesi (İsteğe Bağlı)'), {
      target: { files: [file] },
    })
    fireEvent.click(screen.getByRole('button', { name: 'İşlemi Tamamla' }))

    await waitFor(() => expect(mocks.completeSgkProcessing).toHaveBeenCalledWith('sgk-1', file))
  })
})
