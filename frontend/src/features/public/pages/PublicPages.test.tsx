import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { publicApi } from '../../../lib/api'
import { EmployerApprovalPage } from './EmployerApprovalPage'
import { EmployerEvaluationPage } from './EmployerEvaluationPage'
import { PublicVerificationPage } from './PublicVerificationPage'

function renderRoute(element: ReactNode, path: string) {
  return render(<QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={[path]}><Routes><Route path="/employer/evaluate/:token" element={element} /><Route path="/employer/approve/:token" element={element} /><Route path="/verify/:internshipId" element={element} /></Routes></MemoryRouter></QueryClientProvider>)
}

describe('public employer and verification pages', () => {
  afterEach(() => vi.restoreAllMocks())

  it('loads employer context and daily logs from the token endpoints', async () => {
    vi.spyOn(publicApi, 'get').mockImplementation(async (url) => ({ data: url.includes('daily-logs') ? [{ logDate: '2026-07-01', content: 'İlk gün' }] : { valid: true, internshipId: 'i-1', studentName: 'Ayşe Yılmaz', companyName: 'KTÜN', startDate: '2026-07-01', endDate: '2026-07-30' } } as never))
    renderRoute(<EmployerEvaluationPage />, '/employer/evaluate/token-1')
    await waitFor(() => expect(screen.getByText(/Ayşe Yılmaz/)).toBeVisible())
    expect(screen.getByText('İlk gün')).toBeVisible()
  })

  it('submits all seven grades with the existing trimmed name and raw optional comments, then shows the returned timestamp', async () => {
    vi.spyOn(publicApi, 'get').mockImplementation(async (url) => ({
      data: url.includes('daily-logs')
        ? []
        : { valid: true, internshipId: 'i-1', studentName: 'Ayşe Yılmaz', companyName: 'KTÜN', startDate: '2026-07-01', endDate: '2026-07-30' },
    } as never))
    const post = vi.spyOn(publicApi, 'post').mockResolvedValue({
      data: { employerLogsApprovedAt: '2026-08-02T10:00:00.000Z' },
    } as never)

    renderRoute(<EmployerEvaluationPage />, '/employer/evaluate/token-1')

    const submitButton = await screen.findByRole('button', { name: 'Değerlendirmeyi Gönder ve İmzala' })
    expect(submitButton).toBeDisabled()
    fireEvent.change(screen.getByLabelText('Yetkili Amir Adı Soyadı'), {
      target: { value: '  Ada Yılmaz  ' },
    })

    const criteria = [
      ['attendance', 'Devam durumu'],
      ['effort', 'Çaba ve sorumluluk'],
      ['timeliness', 'Zamanında tamamlama'],
      ['conduct', 'Mesleki davranış'],
      ['teamwork', 'Takım çalışması'],
      ['ethics', 'Etik ve güvenilirlik'],
      ['self_improvement', 'Kendini geliştirme'],
    ] as const
    for (const [, label] of criteria) {
      fireEvent.change(screen.getByLabelText(label), { target: { value: 'A' } })
    }
    fireEvent.change(screen.getByLabelText('İşveren Genel Görüş ve Yorumları (İsteğe Bağlı)'), {
      target: { value: '  Başarılı bir staj dönemi  ' },
    })

    expect(submitButton).toBeEnabled()
    fireEvent.click(submitButton)

    await screen.findByRole('heading', { name: 'Değerlendirme Başarıyla Alındı' })
    expect(post).toHaveBeenCalledWith('/employer-evaluation/submit', {
      token: 'token-1',
      employerName: 'Ada Yılmaz',
      grades: {
        attendance: 'A',
        effort: 'A',
        timeliness: 'A',
        conduct: 'A',
        teamwork: 'A',
        ethics: 'A',
        self_improvement: 'A',
      },
      comments: '  Başarılı bir staj dönemi  ',
    })
    expect(screen.getByText(/Dijital İmza Zaman Damgası:/)).toBeVisible()
  })

  it('keeps the current form visible and displays the normalized error when submission fails', async () => {
    vi.spyOn(publicApi, 'get').mockImplementation(async (url) => ({
      data: url.includes('daily-logs')
        ? []
        : { valid: true, internshipId: 'i-1', studentName: 'Ayşe Yılmaz', companyName: 'KTÜN', startDate: '2026-07-01', endDate: '2026-07-30' },
    } as never))
    vi.spyOn(publicApi, 'post').mockRejectedValue({ response: { data: { message: 'Token süresi doldu' } } })

    renderRoute(<EmployerEvaluationPage />, '/employer/evaluate/token-1')
    fireEvent.change(await screen.findByLabelText('Yetkili Amir Adı Soyadı'), {
      target: { value: 'Ada Yılmaz' },
    })
    for (const label of [
      'Devam durumu',
      'Çaba ve sorumluluk',
      'Zamanında tamamlama',
      'Mesleki davranış',
      'Takım çalışması',
      'Etik ve güvenilirlik',
      'Kendini geliştirme',
    ]) {
      fireEvent.change(screen.getByLabelText(label), { target: { value: 'B' } })
    }

    fireEvent.click(screen.getByRole('button', { name: 'Değerlendirmeyi Gönder ve İmzala' }))

    expect(await screen.findByText('Token süresi doldu')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Değerlendirmeyi Gönder ve İmzala' })).toBeEnabled()
    expect(screen.getByLabelText('Yetkili Amir Adı Soyadı')).toHaveValue('Ada Yılmaz')
  })

  it('renders a public verification result with digital approval stamp', async () => {
    vi.spyOn(publicApi, 'get').mockResolvedValue({ data: { internshipId: 'i-1', studentName: 'Ayşe Yılmaz', studentNumber: '123', companyName: 'KTÜN', status: 'COMPLETED', startDate: '2026-07-01', endDate: '2026-07-30', employerApprovalTimestamp: null, commissionApprovalTimestamp: null, employerLogsApprovedAt: '2026-08-01T10:00:00Z', isValid: true } } as never)
    renderRoute(<PublicVerificationPage />, '/verify/i-1')
    await waitFor(() => expect(screen.getByText('DOĞRULANDI')).toBeVisible())
    expect(screen.getByText(/dijital olarak imzalandı/)).toBeVisible()
  })

  it('sends the approval token and keeps blank optional SGK and IBAN fields undefined', async () => {
    const post = vi.spyOn(publicApi, 'post').mockResolvedValue({ data: {} } as never)
    renderRoute(<EmployerApprovalPage />, '/employer/approve/approval-token')

    fireEvent.click(await screen.findByRole('button', { name: 'Stajı onayla' }))

    expect(post).toHaveBeenCalledWith('/public/internship/employer-approve', {
      token: 'approval-token',
      sgkNumber: undefined,
      iban: undefined,
    })
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Staj başvurusu başarıyla onaylandı.',
    )
  })

  it('retains approval fields and reports the normalized error when employer approval fails', async () => {
    vi.spyOn(publicApi, 'post').mockRejectedValue({
      response: { data: { message: 'İşveren tokenı geçersiz' } },
    })
    renderRoute(<EmployerApprovalPage />, '/employer/approve/approval-token')

    fireEvent.change(await screen.findByLabelText('SGK numarası (isteğe bağlı)'), {
      target: { value: 'SGK-123' },
    })
    fireEvent.change(screen.getByLabelText('IBAN (isteğe bağlı)'), {
      target: { value: 'TR00 0000' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Stajı onayla' }))

    expect(await screen.findByText('İşveren tokenı geçersiz')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Tekrar dene' }))
    expect(screen.getByLabelText('SGK numarası (isteğe bağlı)')).toHaveValue('SGK-123')
    expect(screen.getByLabelText('IBAN (isteğe bağlı)')).toHaveValue('TR00 0000')
  })
})
