import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { AdminDashboardSummary } from '../api'
import { AdminDashboardStatusDistribution } from './AdminDashboardStatusDistribution'

const items: AdminDashboardSummary['statusDistribution'] = [
  { status: 'GRADED', label: 'Graded', count: 3 },
  { status: 'COMPLETED', label: 'Completed', count: 2 },
  { status: 'APPROVED_PENDING_SGK', label: 'Awaiting SGK', count: 1 },
  { status: 'REJECTED', label: 'Rejected', count: 1 },
  { status: 'PENDING_EMPLOYER', label: 'Employer review', count: 1 },
  { status: 'PENDING_COMMISSION', label: 'Commission review', count: 1 },
  { status: 'REVISION', label: 'Revision', count: 1 },
  { status: 'DRAFT', label: 'Draft', count: 1 },
]

function renderDistribution() {
  return render(
    <AdminDashboardStatusDistribution
      items={items}
      maxCount={4}
      activePipelinePercentage={92.4}
      totalFiles={1234}
    />,
  )
}

describe('AdminDashboardStatusDistribution', () => {
  it('keeps status order, labels, rounded bar widths, and totals', () => {
    renderDistribution()

    const rows = items.map((item) =>
      screen.getByText(item.label).closest('div.rounded'),
    )
    expect(rows.map((row) => row?.querySelector('.mt-1.h-1.rounded > div')?.getAttribute('style'))).toEqual([
      'width: 75%;',
      'width: 50%;',
      'width: 25%;',
      'width: 25%;',
      'width: 25%;',
      'width: 25%;',
      'width: 25%;',
      'width: 25%;',
    ])
    expect(screen.getByText(/Aktif Pipeline Yükü:/)).toHaveTextContent('%92.4')
    expect(screen.getByText(/Net Dosya:/)).toHaveTextContent('1.234 Adet')
  })

  it('preserves status tones and the special SGK/completion row backgrounds', () => {
    renderDistribution()

    const expectedStyles = [
      ['Graded', 'bg-emerald-500', 'bg-emerald-50'],
      ['Completed', 'bg-emerald-500', 'bg-emerald-50'],
      ['Awaiting SGK', 'bg-red', 'bg-red/5'],
      ['Rejected', 'bg-red', ''],
      ['Employer review', 'bg-gold', ''],
      ['Commission review', 'bg-gold', ''],
      ['Revision', 'bg-gold', ''],
      ['Draft', 'bg-navy', ''],
    ]

    for (const [label, barColor, rowBackground] of expectedStyles) {
      const row = screen.getByText(label).closest('div.rounded')
      expect(row?.querySelector('.mt-1.h-1.rounded > div')).toHaveClass(barColor)
      if (rowBackground) expect(row).toHaveClass(rowBackground)
    }
  })
})
