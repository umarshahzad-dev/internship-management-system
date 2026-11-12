import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { InternshipActionPage } from './InternshipActionPage'

const mocks = vi.hoisted(() => ({
  mutation: {
    isError: false,
    isPending: false,
    mutateAsync: vi.fn(),
  },
}))

vi.mock('../internship.queries', () => ({
  useInternshipAction: () => mocks.mutation,
}))

function renderActionPage(action: 'approve' | 'reject' | 'request-revision' | 'finalize') {
  return render(
    <MemoryRouter initialEntries={['/internships/internship-1/action']}>
      <Routes>
        <Route
          path="/internships/:id/action"
          element={<InternshipActionPage action={action} title="Staj işlemi" />}
        />
      </Routes>
    </MemoryRouter>,
  )
}

describe('InternshipActionPage', () => {
  beforeEach(() => {
    mocks.mutation.isError = false
    mocks.mutation.isPending = false
    mocks.mutation.mutateAsync.mockReset()
  })

  it('requires a non-blank reason before confirming a rejection', () => {
    renderActionPage('reject')
    fireEvent.change(screen.getByLabelText('Gerekçe'), { target: { value: '   ' } })
    fireEvent.click(screen.getByRole('button', { name: 'İşlemi tamamla' }))

    expect(
      screen.getByText('Devam etmeden önce bir gerekçe girin.'),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'İşlemi onayla' }))

    expect(mocks.mutation.mutateAsync).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('passes the original reason text for revision requests', () => {
    renderActionPage('request-revision')
    fireEvent.change(screen.getByLabelText('Gerekçe'), {
      target: { value: '  Belgeyi yenileyin  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'İşlemi tamamla' }))
    fireEvent.click(screen.getByRole('button', { name: 'İşlemi onayla' }))

    expect(mocks.mutation.mutateAsync).toHaveBeenCalledWith({
      reason: '  Belgeyi yenileyin  ',
    })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('submits approval without a reason', () => {
    renderActionPage('approve')
    fireEvent.click(screen.getByRole('button', { name: 'İşlemi tamamla' }))
    fireEvent.click(screen.getByRole('button', { name: 'İşlemi onayla' }))

    expect(mocks.mutation.mutateAsync).toHaveBeenCalledWith(undefined)
  })
})
