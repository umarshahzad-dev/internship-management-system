import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { EvaluationListItem } from '../api'
import { AcademicEvaluationsListView } from './AcademicEvaluationsListView'

const evaluation: EvaluationListItem = {
  internshipId: 'internship-1',
  studentName: 'Ada Student',
  studentNumber: '2026001',
  companyName: 'Example Company',
  endDate: '2026-06-01',
  employerEvaluationStatus: 'SUBMITTED',
  submittedAt: null,
}

function renderList(overrides: Partial<Parameters<typeof AcademicEvaluationsListView>[0]> = {}) {
  const props: Parameters<typeof AcademicEvaluationsListView>[0] = {
    data: { items: [evaluation], total: 16 },
    isLoading: false,
    isError: false,
    search: '',
    page: 1,
    totalPages: 2,
    onSearchChange: vi.fn(),
    onRetry: vi.fn(),
    onPageChange: vi.fn(),
    onSelect: vi.fn(),
    ...overrides,
  }

  return {
    props,
    ...render(
      <MemoryRouter>
        <AcademicEvaluationsListView {...props} />
      </MemoryRouter>,
    ),
  }
}

describe('AcademicEvaluationsListView', () => {
  it('renders the existing loading, error, and empty states', () => {
    const loading = renderList({ isLoading: true })
    expect(screen.getByText('Değerlendirme kuyruğu yükleniyor…')).toBeVisible()
    loading.unmount()

    const error = renderList({ isError: true })
    expect(screen.getByText('Değerlendirmeler alınamadı')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: /tekrar/i }))
    expect(error.props.onRetry).toHaveBeenCalledOnce()
    error.unmount()

    renderList({ data: { items: [], total: 0 } })
    expect(screen.getByText('Değerlendirme bekleyen staj yok')).toBeVisible()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('passes the current search text to its owner', () => {
    const { props } = renderList({ search: 'Ada' })

    fireEvent.change(screen.getByRole('searchbox', { name: 'Ara' }), {
      target: { value: 'Bora' },
    })

    expect(props.onSearchChange).toHaveBeenCalledWith('Bora')
  })

  it('preserves row selection and pagination callbacks', () => {
    const { props } = renderList()

    fireEvent.click(screen.getByRole('button', { name: 'Değerlendir' }))
    fireEvent.click(screen.getByRole('button', { name: 'Sayfa 2' }))

    expect(props.onSelect).toHaveBeenCalledWith('internship-1')
    expect(props.onPageChange).toHaveBeenCalledWith(2)
    expect(screen.getByText('Ada Student')).toBeVisible()
    expect(screen.getByText('Example Company')).toBeVisible()
  })
})
