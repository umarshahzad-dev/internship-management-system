import { describe, expect, it } from 'vitest'
import { getInternshipListStatusPresentation } from './internship-list-status'

describe('getInternshipListStatusPresentation', () => {
  it.each([
    ['COMPLETED', 'Arşivlendi / Tamamlandı', 'success'],
    ['GRADED', 'Notlandırıldı', 'success'],
    ['PENDING_EMPLOYER', 'Firma Kabul Belgesi İncelemesi', 'warning'],
    ['PENDING_COMMISSION', 'Bölüm Ön Kontrol / Komisyon Onayı Bekleyen', 'warning'],
    ['APPROVED_PENDING_SGK', 'SGK Giriş Onayı Bekleyen', 'warning'],
    ['SUBMITTED', 'Gönderildi', 'warning'],
    ['REVISION', 'Revizyon Bekleyen', 'warning'],
    ['REVISION_REQUESTED', 'Revizyon Bekleyen', 'warning'],
    ['REVISION_REQUIRED', 'Revizyon gerekli', 'warning'],
    ['REJECTED', 'Reddedildi', 'danger'],
    ['WITHDRAWN', 'İptal / İade Edilen', 'danger'],
    ['APPROVED', 'Onaylandı', 'info'],
    ['ACTIVE', 'Aktif Devam Eden Staj', 'info'],
    ['UNKNOWN_STATUS', 'UNKNOWN_STATUS', 'info'],
  ] as const)(
    'preserves the label and badge tone for %s',
    (status, label, variant) => {
      expect(getInternshipListStatusPresentation(status)).toEqual({
        label,
        variant,
        includeOngoingDescription: false,
      })
    },
  )

  it('includes the existing screen-reader description only for ongoing internships', () => {
    expect(getInternshipListStatusPresentation('ONGOING')).toEqual({
      label: 'Aktif Devam Eden Staj',
      variant: 'info',
      includeOngoingDescription: true,
    })
  })
})
