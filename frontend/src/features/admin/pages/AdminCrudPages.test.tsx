import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastContext } from '../../../components/ui/toast-context'
import { api } from '../../../lib/api'
import { AdminCrudPage } from './AdminCrudPages'

const mockToast = {
  addToast: vi.fn(() => 1),
  dismissToast: vi.fn(),
}

function renderAdminCrudPage(domain: 'companies' | 'document-types' | 'calendars' | 'holidays') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <ToastContext.Provider value={mockToast}>
        <MemoryRouter>
          <AdminCrudPage domain={domain} />
        </MemoryRouter>
      </ToastContext.Provider>
    </QueryClientProvider>,
  )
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
})
