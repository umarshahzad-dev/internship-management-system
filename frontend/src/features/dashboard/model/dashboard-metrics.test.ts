import { describe, expect, it } from 'vitest'
import type { InternshipListItem } from '../../internships/internship.types'
import { getDashboardMetrics } from './dashboard-metrics'

function internship(status: string): InternshipListItem {
  return {
    id: status,
    status,
    startDate: '2026-06-01',
    endDate: '2026-07-01',
  }
}

describe('getDashboardMetrics', () => {
  it('keeps student active and completed status groupings', () => {
    const metrics = getDashboardMetrics('STUDENT', [
      internship('ONGOING'),
      internship('EVALUATION'),
      internship('COMPLETED'),
      internship('GRADED'),
      internship('PENDING_EMPLOYER'),
    ])

    expect(metrics.map(({ label, value }) => [label, value])).toEqual([
      ['Toplam staj', 5],
      ['Aktif süreç', 2],
      ['Tamamlanan', 2],
    ])
  })

  it('keeps the administrator and department status groupings distinct', () => {
    const internships = [
      internship('PENDING_EMPLOYER'),
      internship('PENDING_COMMISSION'),
      internship('APPROVED_PENDING_SGK'),
      internship('EVALUATION'),
      internship('SUBMITTED'),
      internship('APPROVED'),
      internship('ONGOING'),
      internship('COMPLETED'),
      internship('GRADED'),
    ]

    expect(getDashboardMetrics('ADMIN', internships).map(({ label, value }) => [label, value])).toEqual([
      ['Toplam başvuru', 9],
      ['Onay bekleyen', 3],
      ['Tamamlanan', 1],
    ])
    expect(getDashboardMetrics('ACADEMIC', internships).map(({ label, value }) => [label, value])).toEqual([
      ['Bölüm başvuruları', 9],
      ['İşlem bekleyen', 5],
      ['Belge kontrolü', 3],
    ])
    expect(getDashboardMetrics('ADMINISTRATIVE', internships)).toEqual(
      getDashboardMetrics('ACADEMIC', internships),
    )
  })
})
