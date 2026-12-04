import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AdministrativeInternshipStatusBadge } from './AdministrativeInternshipStatusBadge'

describe('AdministrativeInternshipStatusBadge', () => {
  it.each([
    ['APPROVED_PENDING_SGK', 'SGK Bekleyen', 'bg-red/10', 'text-red'],
    ['ONGOING', 'Aktif Staj', 'bg-blue-100', 'text-blue-800'],
    ['ACTIVE', 'Aktif Staj', 'bg-blue-100', 'text-blue-800'],
    ['PENDING_EVALUATION', 'İşveren Değerlendirmesi Bekleyen', 'bg-amber-100', 'text-amber-900'],
    ['EVALUATION', 'Değerlendirme', 'bg-amber-100', 'text-amber-900'],
    ['REVISION_REQUESTED', 'Düzeltme İstendi', 'bg-amber-100', 'text-amber-900'],
    ['GRADED', 'Notlandırıldı', 'bg-emerald-100', 'text-emerald-800'],
    ['COMPLETED', 'Tamamlandı', 'bg-emerald-100', 'text-emerald-800'],
    ['REJECTED', 'Reddedildi', 'bg-red/10', 'text-red'],
    ['WITHDRAWN', 'Geri Çekildi', 'bg-red/10', 'text-red'],
    ['CUSTOM_STATE', 'CUSTOM_STATE', 'bg-amber-100', 'text-amber-900'],
    [undefined, '—', 'bg-amber-100', 'text-amber-900'],
  ] as const)(
    'preserves the label and tone for status %s',
    (
      status: string | undefined,
      label: string,
      backgroundClass: string,
      textClass: string,
    ) => {
      render(<AdministrativeInternshipStatusBadge status={status} />)

      const badge = screen.getByText(label)
      expect(badge).toBeVisible()
      expect(badge).toHaveClass(backgroundClass, textClass)
    },
  )
})
