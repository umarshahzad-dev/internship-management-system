import { act, renderHook, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { useTableUrlState } from './useTableUrlState'

describe('useTableUrlState', () => {
  it('keeps the current page when a filter changes', async () => {
    const { result } = renderHook(() => useTableUrlState(), {
      wrapper: ({ children }) => <MemoryRouter initialEntries={['/?page=3&status=ACTIVE']}>
        {children}
      </MemoryRouter>,
    })

    act(() => result.current.update({ filters: { status: 'PENDING' } }))

    await waitFor(() => expect(result.current.filters.status).toBe('PENDING'))
    expect(result.current.page).toBe(3)
  })

  it('resets to the first page when search changes', async () => {
    const { result } = renderHook(() => useTableUrlState(), {
      wrapper: ({ children }) => <MemoryRouter initialEntries={['/?page=3&status=ACTIVE']}>
        {children}
      </MemoryRouter>,
    })

    act(() => result.current.update({ search: 'Ada' }))

    await waitFor(() => expect(result.current.search).toBe('Ada'))
    expect(result.current.page).toBe(1)
    expect(result.current.filters.status).toBe('ACTIVE')
  })
})
