import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AcademicDashboardQuickActions } from './AcademicDashboardQuickActions'

describe('AcademicDashboardQuickActions', () => {
  it('preserves each existing quick-action destination', () => {
    const onNavigate = vi.fn()
    render(<AcademicDashboardQuickActions onNavigate={onNavigate} />)

    fireEvent.click(screen.getByText('Başvuruları İncele'))
    fireEvent.click(screen.getByText('Staj Defteri Değerlendir'))
    fireEvent.click(screen.getByText('Bölüm Belge Türleri'))
    fireEvent.click(screen.getByText('Yardımcı Dokümanlar'))
    fireEvent.click(screen.getByRole('button', { name: 'Duyuruları Yönet' }))

    expect(onNavigate.mock.calls).toEqual([
      ['/academic/applications'],
      ['/academic/evaluations'],
      ['/academic/document-types'],
      ['/academic/resources'],
      ['/academic/announcements'],
    ])
  })
})
