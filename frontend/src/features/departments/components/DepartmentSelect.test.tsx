import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { vi } from 'vitest'
import { describe, expect, it } from 'vitest'
import { DepartmentSelect } from './DepartmentSelect'
import type { DepartmentSelectProps } from './DepartmentSelect'

vi.mock('../hooks/useDepartments', () => ({
  useDepartments: () => ({ data: [{ id: 'd1', name: 'Bilgisayar Mühendisliği' }, { id: 'd2', name: 'Elektrik Elektronik Mühendisliği' }] }),
}))

function renderSelect(onChange = vi.fn(), props: Partial<DepartmentSelectProps> = {}) {
  const client = new QueryClient()
  return {
    onChange,
    ...render(
      <QueryClientProvider client={client}>
        <DepartmentSelect value="" onChange={onChange} {...props} />
      </QueryClientProvider>,
    ),
  }
}

describe('DepartmentSelect', () => {
  it('opens, filters, selects, and closes', () => {
    const { onChange } = renderSelect()
    fireEvent.click(screen.getByRole('button', { name: /bölüm/i }))
    expect(screen.getByRole('option', { name: 'Bilgisayar Mühendisliği' })).toBeInTheDocument()
    fireEvent.change(screen.getByRole('textbox', { name: 'Bölüm ara' }), { target: { value: 'Elektrik' } })
    expect(screen.queryByRole('option', { name: 'Bilgisayar Mühendisliği' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('option', { name: 'Elektrik Elektronik Mühendisliği' }).querySelector('button') as HTMLElement)
    expect(onChange).toHaveBeenCalledWith('d2')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('supports keyboard selection and escape', () => {
    const { onChange } = renderSelect()
    const trigger = screen.getByRole('button', { name: /bölüm/i })
    fireEvent.click(trigger)
    const search = screen.getByRole('textbox', { name: 'Bölüm ara' })
    fireEvent.keyDown(search, { key: 'ArrowDown' })
    fireEvent.keyDown(search, { key: 'Enter' })
    expect(onChange).toHaveBeenCalledWith('d2')
    fireEvent.click(trigger)
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Bölüm ara' }), { key: 'Escape' })
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('clears an optional selection and closes the menu', () => {
    const { onChange } = renderSelect()
    fireEvent.click(screen.getByRole('button', { name: /bölüm/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Temizle' }))

    expect(onChange).toHaveBeenCalledWith('')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('keeps required selections from being cleared and shows the error', () => {
    renderSelect(vi.fn(), { required: true, error: 'Bölüm gerekli' })
    fireEvent.click(screen.getByRole('button', { name: /bölüm/i }))

    expect(screen.getByText('Bölüm *')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Bölüm gerekli')
    expect(screen.queryByRole('button', { name: 'Temizle' })).not.toBeInTheDocument()
  })

  it('does not open when disabled', () => {
    renderSelect(vi.fn(), { disabled: true })
    const trigger = screen.getByRole('button', { name: /bölüm/i })

    expect(trigger).toBeDisabled()
    fireEvent.click(trigger)
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })
})
