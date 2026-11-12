import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '../../../components/ui'
import { api } from '../../../lib/api'
import { SystemConfigsPage } from './SystemConfigsPage'

vi.mock('../../departments/hooks/useDepartments', () => ({
  useDepartments: () => ({ data: [] }),
}))

function renderSystemConfigsPage(role: 'ADMIN' | 'PUBLIC') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <SystemConfigsPage role={role} />
        </ToastProvider>
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

describe('SystemConfigsPage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('keeps public configuration read-only', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        items: [{ key: 'MAINTENANCE_MODE', value: 'false', description: 'Maintenance flag' }],
        total: 1,
      },
    } as never)

    renderSystemConfigsPage('PUBLIC')

    expect(await screen.findByRole('checkbox', { name: 'Bakım modu' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Güncelle' })).not.toBeInTheDocument()
  })

  it('preserves administrator edit value and global update request', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        items: [{ key: 'MAINTENANCE_MODE', value: 'false', description: 'Maintenance flag' }],
        total: 1,
      },
    } as never)
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: {} } as never)

    renderSystemConfigsPage('ADMIN')

    fireEvent.click(await screen.findByRole('button', { name: 'Güncelle' }))
    expect(screen.getByLabelText('Değer')).toHaveValue('false')
    fireEvent.click(screen.getByRole('button', { name: 'Kaydet' }))

    await waitFor(() => expect(patch).toHaveBeenCalledWith('/system-configs/MAINTENANCE_MODE', {
      value: 'false',
    }))
  })

  it('preserves maintenance-mode confirmation and stored value', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        items: [{ key: 'MAINTENANCE_MODE', value: 'false', description: 'Maintenance flag' }],
        total: 1,
      },
    } as never)
    const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: {} } as never)

    renderSystemConfigsPage('ADMIN')

    fireEvent.click(await screen.findByRole('checkbox', { name: 'Bakım modu' }))
    expect(screen.getByRole('heading', { name: 'Bakım modu' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Devam et' }))

    await waitFor(() => expect(patch).toHaveBeenCalledWith('/system-configs/MAINTENANCE_MODE', {
      value: 'true',
    }))
  })
})
