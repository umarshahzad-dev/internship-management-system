import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { ApplicationListItem } from '../api'
import { AcademicApplicationsTable } from './AcademicApplicationsTable'

const statuses = [
  ['PENDING_COMMISSION', 'Komisyon Onayı Bekliyor', 'bg-amber-100'],
  ['REVISION_REQUESTED', 'Düzeltme İstendi', 'bg-amber-100'],
  ['REVISION', 'Düzeltme İstendi', 'bg-amber-100'],
  ['APPROVED_PENDING_SGK', 'SGK Bekliyor', 'bg-blue-100'],
  ['ONGOING', 'Staj Devam Ediyor', 'bg-emerald-100'],
  ['REJECTED', 'Reddedildi', 'bg-red/10'],
  ['COMPLETED', 'Tamamlandı', 'bg-emerald-100'],
  ['UNKNOWN_STATUS', 'UNKNOWN_STATUS', 'bg-gray-100'],
] as const

function createApplication(status: string, index: number): ApplicationListItem {
  return {
    id: `application-${index}`,
    studentNumber: `20260${index}`,
    studentName: `Student ${index}`,
    companyName: `Company ${index}`,
    startDate: '2026-07-01',
    endDate: '2026-07-30',
    submittedAt: null,
    status,
  }
}

describe('AcademicApplicationsTable', () => {
  it('preserves application columns, status labels and variants, and review callbacks', () => {
    const onReview = vi.fn()
    const applications = statuses.map(([status], index) => createApplication(status, index))

    render(<AcademicApplicationsTable applications={applications} onReview={onReview} />)

    for (const [index, [, label, variantClass]] of statuses.entries()) {
      const row = screen.getByRole('row', { name: new RegExp(`Student ${index}`) })
      expect(within(row).getByText(`20260${index}`)).toBeVisible()
      expect(within(row).getByText(`Company ${index}`)).toBeVisible()
      expect(within(row).getByText('2026-07-01 → 2026-07-30')).toBeVisible()

      const badge = within(row).getByText(label)
      expect(badge).toBeVisible()
      expect(badge.className).toContain(variantClass)

      fireEvent.click(within(row).getByRole('button', { name: 'İncele' }))
      expect(onReview).toHaveBeenLastCalledWith(`application-${index}`)
    }
  })

  it('retains the existing table column headings', () => {
    render(<AcademicApplicationsTable applications={[]} onReview={vi.fn()} />)

    const headings = screen.getAllByRole('columnheader').map((heading) => heading.textContent)
    expect(headings).toEqual(['ÖĞRENCİ NO', 'AD SOYAD', 'FİRMA', 'TARİH ARALIĞI', 'DURUM', 'İŞLEMLER'])
  })
})
