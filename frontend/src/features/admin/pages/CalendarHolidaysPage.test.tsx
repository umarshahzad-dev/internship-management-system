import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '../../../components/ui'
import { api } from '../../../lib/api'
import { CalendarHolidaysPage } from './CalendarHolidaysPage'

vi.mock('../../../lib/api', () => ({
  api: {
    get: vi.fn(async (url: string) => ({ data: url === '/calendars' ? { items: [{ id: 'term-1', termName: '2032 Güz', applicationStart: '2032-06-01', applicationEnd: '2032-06-30', internshipStart: '2032-07-01', internshipEnd: '2032-07-31' }], total: 1, page: 1, pageSize: 20 } : { items: [{ id: 'holiday-1', holidayDate: '2032-08-30', name: 'Zafer Bayramı', departmentId: null }], total: 1, page: 1, pageSize: 20 } })),
    post: vi.fn(), patch: vi.fn(), delete: vi.fn(),
  },
  unwrapPaginatedResult: <T,>(payload: T[] | { items?: T[]; total?: number; page?: number; pageSize?: number }) => Array.isArray(payload) ? { items: payload, total: payload.length, page: 1, pageSize: 20 } : { items: payload.items ?? [], total: payload.total ?? 0, page: payload.page ?? 1, pageSize: payload.pageSize ?? 20 },
}))

vi.mock('../../departments/hooks/useDepartments', () => ({ useDepartments: () => ({ data: [] }) }))

describe('CalendarHolidaysPage', () => {
  it('prefills the term modal from the selected row', async () => {
    const user = userEvent.setup()
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<MemoryRouter initialEntries={['/calendar']}><QueryClientProvider client={client}><ToastProvider><CalendarHolidaysPage /></ToastProvider></QueryClientProvider></MemoryRouter>)

    await user.click(await screen.findByRole('button', { name: 'Düzenle' }))
    expect(screen.getByLabelText('Dönem adı')).toHaveValue('2032 Güz')
    expect(screen.getByLabelText('Başvuru başlangıcı')).toHaveValue('2032-06-01')
  })

  it('prefills the holiday modal from the selected row', async () => {
    const user = userEvent.setup()
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<MemoryRouter initialEntries={['/calendar?tab=holidays']}><QueryClientProvider client={client}><ToastProvider><CalendarHolidaysPage /></ToastProvider></QueryClientProvider></MemoryRouter>)

    await user.click(await screen.findByRole('button', { name: 'Düzenle' }))
    expect(screen.getByLabelText('Tarih')).toHaveValue('2032-08-30')
    expect(screen.getByLabelText('Açıklama')).toHaveValue('Zafer Bayramı')
  })

  it('creates a term with the existing form payload and success feedback', async () => {
    const user = userEvent.setup()
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<MemoryRouter initialEntries={['/calendar']}><QueryClientProvider client={client}><ToastProvider><CalendarHolidaysPage /></ToastProvider></QueryClientProvider></MemoryRouter>)

    await user.click(await screen.findByRole('button', { name: '+ Yeni Dönem Ekle' }))
    await user.type(screen.getByLabelText('Dönem adı'), '2033 Bahar')
    await user.type(screen.getByLabelText('Başvuru başlangıcı'), '2033-01-01')
    await user.type(screen.getByLabelText('Başvuru bitişi'), '2033-01-31')
    await user.type(screen.getByLabelText('Staj başlangıcı'), '2033-02-01')
    await user.type(screen.getByLabelText('Staj bitişi'), '2033-02-28')
    await user.click(screen.getByRole('button', { name: 'Kaydet' }))

    expect(api.post).toHaveBeenCalledWith('/calendars', {
      termName: '2033 Bahar', applicationStart: '2033-01-01', applicationEnd: '2033-01-31',
      internshipStart: '2033-02-01', internshipEnd: '2033-02-28',
    })
    expect(await screen.findByText('Kayıt kaydedildi')).toBeInTheDocument()
  })

  it('deletes a selected holiday and preserves the success message', async () => {
    const user = userEvent.setup()
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<MemoryRouter initialEntries={['/calendar?tab=holidays']}><QueryClientProvider client={client}><ToastProvider><CalendarHolidaysPage /></ToastProvider></QueryClientProvider></MemoryRouter>)

    await user.click(await screen.findByRole('button', { name: 'Sil' }))
    await user.click(screen.getByRole('button', { name: 'Sil' }))

    expect(api.delete).toHaveBeenCalledWith('/holidays/holiday-1')
    expect(await screen.findByText('Tatil silindi')).toBeInTheDocument()
  })
})
