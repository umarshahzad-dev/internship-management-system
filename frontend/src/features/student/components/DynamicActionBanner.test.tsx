import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import type { NextActionType } from '../types'
import { DynamicActionBanner } from './DynamicActionBanner'

function CurrentPath() {
  const location = useLocation()
  return <output aria-label="current path">{location.pathname + location.search}</output>
}

const actionCases: Array<{
  action: NextActionType
  heading: string
  description: string
  button: string
  destination: string
  bannerClasses: string[]
  buttonClasses: string[]
}> = [
  {
    action: 'UPLOAD_DOCUMENTS',
    heading: 'Gerekli Evrakları Tamamlayınız',
    description:
      'Staj başvurunuz taslak halindedir. Başvurunuzu staj komisyonuna iletmek için gerekli belgeleri yükleyip teslim ediniz.',
    button: 'Evrakları Yükle / Düzenle',
    destination: '/student/apply?id=internship-7',
    bannerClasses: ['bg-amber-50', 'border-amber-200'],
    buttonClasses: ['bg-amber-700', 'text-white', 'hover:bg-amber-800'],
  },
  {
    action: 'WAIT_FOR_COMMISSION',
    heading: 'Komisyon İncelemesi Devam Ediyor',
    description:
      'Staj başvurunuz akademik staj komisyonuna başarıyla teslim edilmiştir. İnceleme tamamlandığında durumunuz güncellenecektir.',
    button: 'Başvuru Detayını Gör',
    destination: '/student/internships/internship-7',
    bannerClasses: ['bg-blue-50', 'border-blue-200'],
    buttonClasses: ['border-blue-300', 'bg-white', 'text-blue-900', 'hover:bg-blue-50'],
  },
  {
    action: 'WAIT_FOR_SGK',
    heading: 'SGK İşe Giriş Bildirgesi Hazırlanıyor',
    description:
      'Başvurunuz komisyon tarafından onaylandı. İdari personel SGK işlemlerinizi yürütmektedir.',
    button: 'Staj Durumunu İncele',
    destination: '/student/internships/internship-7',
    bannerClasses: ['bg-indigo-50', 'border-indigo-200'],
    buttonClasses: ['border-indigo-300', 'bg-white', 'text-indigo-900', 'hover:bg-indigo-50'],
  },
  {
    action: 'START_LOGGING',
    heading: 'Stajınız Aktif — Günlüklerinizi Giriniz',
    description:
      'Staj süreciniz devam etmektedir. Her iş günü için yaptığınız çalışmaları ve departman bilgilerini günlüğe kaydediniz.',
    button: 'Günlükleri Doldur',
    destination: '/student/internships/internship-7',
    bannerClasses: ['bg-emerald-50', 'border-emerald-200'],
    buttonClasses: ['bg-emerald-700', 'text-white', 'hover:bg-emerald-800'],
  },
  {
    action: 'LOGBOOK_READY',
    heading: 'Tüm Günler Dolduruldu — Defteri Gönderiniz',
    description:
      'Tüm zorunlu iş günleri dolduruldu. Defterinizi onaylayıp işveren değerlendirmesine ve komisyon incelemesine iletebilirsiniz.',
    button: 'Defteri Gönder',
    destination: '/student/internships/internship-7',
    bannerClasses: ['bg-purple-50', 'border-purple-200'],
    buttonClasses: ['bg-purple-700', 'text-white', 'hover:bg-purple-800'],
  },
  {
    action: 'WAIT_FOR_EMPLOYER',
    heading: 'İşveren Değerlendirmesi Bekleniyor',
    description:
      'İşvereninizin e-posta adresine güvenli değerlendirme bağlantısı gönderilmiştir. Değerlendirme tamamlandığında komisyon nihai notu verecektir.',
    button: 'Durumu Görüntüle',
    destination: '/student/internships/internship-7',
    bannerClasses: ['bg-amber-50', 'border-amber-200'],
    buttonClasses: ['border-amber-300', 'bg-white', 'text-amber-900', 'hover:bg-amber-50'],
  },
  {
    action: 'WAIT_FOR_GRADING',
    heading: 'İşveren Değerlendirmesi Tamamlandı',
    description:
      'İşveren stajyer değerlendirme anketini doldurdu. Akademik komisyonun nihai onay ve notlandırması bekleniyor.',
    button: 'Detayları Gör',
    destination: '/student/internships/internship-7',
    bannerClasses: ['bg-sky-50', 'border-sky-200'],
    buttonClasses: ['border-sky-300', 'bg-white', 'text-sky-900', 'hover:bg-sky-50'],
  },
  {
    action: 'REVISION_REQUIRED',
    heading: 'Komisyon Tarafından Düzeltme / Revizyon İstendi',
    description:
      'Staj başvurunuzda veya defterinizde komisyon tarafından eksiklikler tespit edilmiştir. Lütfen notu inceleyip düzeltmeleri tamamlayınız.',
    button: 'Düzeltmeleri Yap',
    destination: '/student/internships/internship-7',
    bannerClasses: ['bg-rose-50', 'border-rose-200'],
    buttonClasses: ['bg-rose-700', 'text-white', 'hover:bg-rose-800'],
  },
  {
    action: 'DONE',
    heading: 'Stajınız Başarıyla Tamamlandı!',
    description:
      'Tüm aşamalar ve değerlendirmeler başarıyla sonuçlandı. Resmî Staj Defteri ve Sicil Fişi belgelerinizi indirebilirsiniz.',
    button: 'Belgeleri ve Sonucu Gör',
    destination: '/student/internships/internship-7',
    bannerClasses: ['bg-emerald-50', 'border-emerald-200'],
    buttonClasses: ['bg-emerald-700', 'text-white', 'hover:bg-emerald-800'],
  },
]

describe('DynamicActionBanner', () => {
  it.each(actionCases)(
    'preserves the $action message, action label, and destination',
    ({ action, heading, description, button, destination, bannerClasses, buttonClasses }) => {
      render(
        <MemoryRouter>
          <DynamicActionBanner internshipId="internship-7" nextAction={action} />
          <CurrentPath />
        </MemoryRouter>,
      )

      const title = screen.getByRole('heading', { name: heading })
      expect(title).toBeVisible()
      expect(screen.getByText(description)).toBeVisible()
      expect(title.closest('.p-5')).toHaveClass(...bannerClasses)
      const actionButton = screen.getByRole('button', { name: button })
      expect(actionButton).toHaveClass(...buttonClasses)
      fireEvent.click(actionButton)
      expect(screen.getByLabelText('current path')).toHaveTextContent(destination)
    },
  )

  it('shows the revision note only in the revision-required action', () => {
    render(
      <MemoryRouter>
        <DynamicActionBanner
          internshipId="internship-7"
          nextAction="REVISION_REQUIRED"
          revisionNote="Günlük kayıtlarınızı düzeltiniz."
        />
      </MemoryRouter>,
    )

    expect(screen.getByText('Komisyon Notu:')).toBeVisible()
    expect(screen.getByText('Günlük kayıtlarınızı düzeltiniz.')).toBeVisible()
  })
})
