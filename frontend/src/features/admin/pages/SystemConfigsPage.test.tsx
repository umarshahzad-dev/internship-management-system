import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '../../../components/ui'
import { api } from '../../../lib/api'
import { SystemConfigsPage } from './SystemConfigsPage'

const departmentMocks = vi.hoisted(() => ({
  items: [] as Array<{ id: string; name: string }>,
}))

vi.mock('../../departments/hooks/useDepartments', () => ({
  useDepartments: () => ({ data: departmentMocks.items }),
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
  afterEach(() => {
    vi.restoreAllMocks()
    departmentMocks.items = []
  })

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
    expect(await screen.findByText('Ayar güncellendi.')).toBeInTheDocument()
  })

  it('preserves department-scoped update method and payload', async () => {
    departmentMocks.items = [{ id: 'department-1', name: 'Bilgisayar Mühendisliği' }]
    vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        items: [{ key: 'MAX_INTERNSHIP_DAYS', value: '60', effectiveValue: '55', isOverridden: true }],
        total: 1,
      },
    } as never)
    const put = vi.spyOn(api, 'put').mockResolvedValue({ data: {} } as never)

    renderSystemConfigsPage('ADMIN')
    fireEvent.change(screen.getByLabelText('Kapsam'), { target: { value: 'department-1' } })
    fireEvent.click(await screen.findByRole('button', { name: 'Güncelle' }))
    expect(screen.getByLabelText('Değer')).toHaveValue('55')
    fireEvent.change(screen.getByLabelText('Değer'), { target: { value: '50' } })
    fireEvent.click(screen.getByRole('button', { name: 'Kaydet' }))

    await waitFor(() =>
      expect(put).toHaveBeenCalledWith('/system-configs/override', {
        departmentId: 'department-1',
        key: 'MAX_INTERNSHIP_DAYS',
        value: '50',
      }),
    )
    expect(await screen.findByText('Ayar güncellendi.')).toBeInTheDocument()
  })

  it('preserves department override removal request', async () => {
    departmentMocks.items = [{ id: 'department-1', name: 'Bilgisayar Mühendisliği' }]
    vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        items: [{ key: 'MAX_INTERNSHIP_DAYS', value: '60', effectiveValue: '55', isOverridden: true }],
        total: 1,
      },
    } as never)
    const remove = vi.spyOn(api, 'delete').mockResolvedValue({ data: {} } as never)

    renderSystemConfigsPage('ADMIN')
    fireEvent.change(screen.getByLabelText('Kapsam'), { target: { value: 'department-1' } })
    fireEvent.click(await screen.findByRole('button', { name: 'Varsayılana Dön' }))

    await waitFor(() =>
      expect(remove).toHaveBeenCalledWith('/system-configs/override', {
        params: { departmentId: 'department-1', key: 'MAX_INTERNSHIP_DAYS' },
      }),
    )
    expect(await screen.findByText('Varsayılan ayara dönüldü.')).toBeInTheDocument()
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
