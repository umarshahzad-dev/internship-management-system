import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import type { AdminDashboardSummary } from '../api'
import { AdminDashboardKpiCards } from './AdminDashboardKpiCards'

const kpis: AdminDashboardSummary['kpis'] = {
  totalApplications: 1245,
  pendingSgk: 14,
  activeInternships: 482,
  completed: 615,
  activeCompanies: 68,
  pendingActions: 53,
  rejectedOrRevision: 13,
  activeUsers: 340,
}

function renderCards(values: AdminDashboardSummary['kpis'] = kpis) {
  return render(
    <MemoryRouter>
      <AdminDashboardKpiCards kpis={values} />
    </MemoryRouter>,
  )
}

describe('AdminDashboardKpiCards', () => {
  it('renders the existing KPI order, values, and destinations', () => {
    renderCards()

    const links = screen.getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/admin/internships?term=current',
      '/admin/internships?term=current&status=APPROVED_PENDING_SGK',
      '/admin/internships?term=current&status=ONGOING,ACTIVE',
      '/admin/internships?term=current&status=GRADED',
      '/admin/companies?termActive=true',
      '/admin/internships?term=current&status=PENDING_EMPLOYER,PENDING_COMMISSION',
      '/admin/internships?term=current&status=REJECTED,REVISION',
      '/admin/users',
    ])
    expect(screen.getByText('1245')).toBeVisible()
    expect(screen.getByText('482')).toBeVisible()
    expect(screen.getByText('340')).toBeVisible()
  })

  it('shows the urgent SGK badge only when the pending count is positive', () => {
    const { unmount } = renderCards()
    expect(screen.getByText('ACİL')).toBeVisible()

    unmount()
    renderCards({ ...kpis, pendingSgk: 0 })
    expect(screen.queryByText('ACİL')).not.toBeInTheDocument()
  })
})
