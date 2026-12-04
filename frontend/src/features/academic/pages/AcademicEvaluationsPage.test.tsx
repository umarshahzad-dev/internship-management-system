import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastContext } from '../../../components/ui/toast-context'
import { api } from '../../../lib/api'
import type { EvaluationDetail, EvaluationListItem } from '../api'
import { AcademicEvaluationsPage } from './AcademicEvaluationsPage'

const mockToast = {
  addToast: vi.fn(() => 1),
  dismissToast: vi.fn(),
}

const queueItem: EvaluationListItem = {
  internshipId: 'internship-1',
  studentName: 'Ada Student',
  studentNumber: '2026001',
  companyName: 'Example Company',
  endDate: '2026-06-01',
  employerEvaluationStatus: 'SUBMITTED',
  submittedAt: null,
}

function evaluationDetail(
  evaluation: EvaluationDetail['evaluation'],
  status = evaluation ? 'EVALUATION' : 'PENDING_EVALUATION',
): EvaluationDetail {
  return {
    internship: {
      id: 'internship-1',
      startDate: '2026-05-01',
      endDate: '2026-06-01',
      totalDays: 20,
      status,
    },
    student: { name: 'Ada Student', number: '2026001', department: 'Software Engineering' },
    company: { name: 'Example Company', supervisorName: 'Supervisor' },
    logs: [],
    evaluation,
    documents: {
      basvuruFormuUrl: '/application.pdf',
      stajDefteriUrl: '/logbook.pdf',
      sicilFisiUrl: null,
    },
  }
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  const rendered = render(
    <QueryClientProvider client={queryClient}>
      <ToastContext.Provider value={mockToast}>
        <MemoryRouter>
          <AcademicEvaluationsPage />
        </MemoryRouter>
      </ToastContext.Provider>
    </QueryClientProvider>,
  )

  return { ...rendered, queryClient }
}

function mockEvaluationReads(detail: EvaluationDetail) {
  return vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
    if (url === '/academic/evaluations') {
      return { data: { items: [queueItem], total: 1, page: 1, limit: 15 } } as never
    }
    return { data: detail } as never
  })
}

describe('AcademicEvaluationsPage', () => {
  let createObjectUrlDescriptor: PropertyDescriptor | undefined
  let revokeObjectUrlDescriptor: PropertyDescriptor | undefined

  afterEach(() => {
    if (createObjectUrlDescriptor) {
      Object.defineProperty(window.URL, 'createObjectURL', createObjectUrlDescriptor)
    } else {
      delete (window.URL as Partial<typeof URL>).createObjectURL
    }
    if (revokeObjectUrlDescriptor) {
      Object.defineProperty(window.URL, 'revokeObjectURL', revokeObjectUrlDescriptor)
    } else {
      delete (window.URL as Partial<typeof URL>).revokeObjectURL
    }
    createObjectUrlDescriptor = undefined
    revokeObjectUrlDescriptor = undefined
    vi.restoreAllMocks()
  })

  it('downloads the selected evaluation PDF with its current filename and revokes the object URL', async () => {
    const detail = evaluationDetail(null)
    const pdf = new Blob(['pdf'], { type: 'application/pdf' })
    const get = vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/academic/evaluations') {
        return { data: { items: [queueItem], total: 1, page: 1, limit: 15 } } as never
      }
      if (url === '/academic/evaluations/internship-1') return { data: detail } as never
      return { data: pdf } as never
    })
    const createObjectURL = vi.fn(() => 'blob:evaluation-document')
    const revokeObjectURL = vi.fn()
    const clickedAnchors: HTMLAnchorElement[] = []
    createObjectUrlDescriptor = Object.getOwnPropertyDescriptor(window.URL, 'createObjectURL')
    revokeObjectUrlDescriptor = Object.getOwnPropertyDescriptor(window.URL, 'revokeObjectURL')
    Object.defineProperty(window.URL, 'createObjectURL', { configurable: true, value: createObjectURL })
    Object.defineProperty(window.URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURL })
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clickedAnchors.push(this)
    })
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Değerlendir' }))
    await screen.findByRole('heading', {
      name: 'Staj Defteri ve Notlandırma: Ada Student (2026001)',
    })
    fireEvent.click(await screen.findByRole('button', { name: 'Staj Defteri PDF' }))

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith('/internships/internship-1/staj-defteri', {
        responseType: 'blob',
      })
    })
    expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob))
    expect(clickedAnchors).toHaveLength(1)
    expect(clickedAnchors[0].href).toBe('blob:evaluation-document')
    expect(clickedAnchors[0].getAttribute('download')).toBe('staj-defteri-2026001.pdf')
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:evaluation-document')
  })

  it('shows the current error toast when an evaluation PDF download fails', async () => {
    mockToast.addToast.mockClear()
    const detail = evaluationDetail(null)
    vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/academic/evaluations') {
        return { data: { items: [queueItem], total: 1, page: 1, limit: 15 } } as never
      }
      if (url === '/academic/evaluations/internship-1') return { data: detail } as never
      throw new Error('Download failed')
    })
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Değerlendir' }))
    await screen.findByRole('heading', {
      name: 'Staj Defteri ve Notlandırma: Ada Student (2026001)',
    })
    fireEvent.click(await screen.findByRole('button', { name: 'Staj Defteri PDF' }))

    await waitFor(() => {
      expect(mockToast.addToast).toHaveBeenCalledWith({
        variant: 'error',
        title: 'Belge indirilemedi.',
      })
    })
  })

  it('keeps revision available and finalization disabled without employer evaluation', async () => {
    const get = mockEvaluationReads(evaluationDetail(null))
    renderPage()

    await screen.findByRole('button', { name: 'Değerlendir' })
    expect(get).toHaveBeenCalledWith('/academic/evaluations', {
      params: { status: undefined, page: 1, limit: 15 },
    })
    expect(get).not.toHaveBeenCalledWith('/academic/evaluations/internship-1')
    fireEvent.click(await screen.findByRole('button', { name: 'Değerlendir' }))

    await waitFor(() => {
      expect(get).toHaveBeenCalledWith('/academic/evaluations/internship-1')
    })
    expect(await screen.findByText('İşveren henüz dijital değerlendirme bağlantısını onaylamadı.')).toBeVisible()
    expect(await screen.findByRole('button', { name: 'Düzeltme İste' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Kaldı (Başarısız)' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Geçti (Başarılı)' })).toBeDisabled()
  })

  it('trims the commission note and preserves the pass finalization request', async () => {
    mockEvaluationReads(
      evaluationDetail({
        method: 'SUBMITTED',
        employerName: 'Supervisor',
        grades: {},
        submittedAt: null,
      }),
    )
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)
    const { queryClient } = renderPage()
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries')

    fireEvent.click(await screen.findByRole('button', { name: 'Değerlendir' }))
    expect(await screen.findByText('Supervisor')).toBeVisible()
    fireEvent.click(await screen.findByRole('button', { name: 'Geçti (Başarılı)' }))
    fireEvent.change(screen.getByLabelText('Komisyon Değerlendirme Notu (İsteğe Bağlı)'), {
      target: { value: '  Başarılı tamamlandı  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Onayla ve Kesinleştir' }))

    await waitFor(() => {
      expect(post).toHaveBeenCalledWith('/academic/evaluations/internship-1/finalize', {
        result: 'PASS',
        note: 'Başarılı tamamlandı',
      })
    })
    await waitFor(() => {
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['academic'] })
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['dashboard'] })
    })
  })

  it('requires a ten-character revision reason, trims it, and sends the existing request', async () => {
    mockEvaluationReads(evaluationDetail(null))
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Değerlendir' }))
    await screen.findByText('İşveren henüz dijital değerlendirme bağlantısını onaylamadı.')
    fireEvent.click(screen.getByRole('button', { name: 'Düzeltme İste' }))
    fireEvent.change(screen.getByLabelText('Düzeltme Gerekçesi *'), {
      target: { value: 'kısa' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Düzeltme Talebini Gönder' }))

    expect(post).not.toHaveBeenCalled()
    expect(mockToast.addToast).toHaveBeenLastCalledWith({
      title: 'Uyarı',
      message: 'Gerekçe en az 10 karakter olmalıdır.',
      variant: 'error',
    })

    fireEvent.change(screen.getByLabelText('Düzeltme Gerekçesi *'), {
      target: { value: '  Günlük kayıtları ayrıntılandırın.  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Düzeltme Talebini Gönder' }))

    await waitFor(() => {
      expect(post).toHaveBeenCalledWith(
        '/academic/evaluations/internship-1/request-revision',
        { reason: 'Günlük kayıtları ayrıntılandırın.' },
      )
    })
    expect(mockToast.addToast).toHaveBeenLastCalledWith({
      title: 'Düzeltme İstendi',
      message: 'Staj defteri günlük kayıtları öğrencinin düzenlemesine açıldı.',
      variant: 'success',
    })
  })

  it('validates the manual evaluator name and preserves its trimmed request and default grades', async () => {
    mockEvaluationReads(evaluationDetail(null))
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Değerlendir' }))
    await screen.findByText('İşveren henüz dijital değerlendirme bağlantısını onaylamadı.')
    fireEvent.click(screen.getByRole('button', { name: 'Elden Sicil Fişi Yükle' }))
    fireEvent.click(screen.getByRole('button', { name: 'Kaydet ve Sisteme Aktar' }))

    expect(post).not.toHaveBeenCalled()
    expect(mockToast.addToast).toHaveBeenLastCalledWith({
      title: 'Eksik Alan',
      message: 'Lütfen yetkili adını giriniz.',
      variant: 'error',
    })

    fireEvent.change(screen.getByLabelText('Değerlendiren İş Yeri Yetkilisi / Amir Adı *'), {
      target: { value: '  Ayşe Yılmaz  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Kaydet ve Sisteme Aktar' }))

    await waitFor(() => {
      expect(post).toHaveBeenCalledWith(
        '/academic/evaluations/internship-1/manual-evaluation',
        expect.objectContaining({
          employerName: 'Ayşe Yılmaz',
          grades: {
            attendance: { letter: 'A' },
            effort: { letter: 'A' },
            timeliness: { letter: 'A' },
            conduct: { letter: 'A' },
            teamwork: { letter: 'A' },
            ethics: { letter: 'A' },
            self_improvement: { letter: 'A' },
          },
        }),
      )
    })
  })

  it('resends the employer evaluation link through the existing detail action', async () => {
    mockEvaluationReads(evaluationDetail(null))
    const post = vi.spyOn(api, 'post').mockResolvedValue({
      data: { message: 'Evaluation link sent' },
    } as never)
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Değerlendir' }))
    await screen.findByText('İşveren henüz dijital değerlendirme bağlantısını onaylamadı.')
    fireEvent.click(screen.getByRole('button', { name: 'Değerlendirme Linkini Yeniden Gönder' }))

    await waitFor(() => {
      expect(post).toHaveBeenCalledWith(
        '/academic/evaluations/internship-1/resend-employer-link',
      )
    })
    expect(mockToast.addToast).toHaveBeenLastCalledWith({
      title: 'Bağlantı Gönderildi',
      message: 'Evaluation link sent',
      variant: 'success',
    })
  })

  it('rejects non-PDF scans and preserves the current PDF data-URL request field', async () => {
    mockEvaluationReads(evaluationDetail(null))
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Değerlendir' }))
    await screen.findByText('İşveren henüz dijital değerlendirme bağlantısını onaylamadı.')
    fireEvent.click(screen.getByRole('button', { name: 'Elden Sicil Fişi Yükle' }))

    const fileInput = document.querySelector<HTMLInputElement>('input[type="file"]')
    expect(fileInput).not.toBeNull()
    if (!fileInput) return

    fireEvent.change(fileInput, {
      target: { files: [new File(['not a PDF'], 'notes.txt', { type: 'text/plain' })] },
    })
    expect(mockToast.addToast).toHaveBeenLastCalledWith({
      title: 'Geçersiz Dosya',
      message: 'Yalnızca PDF dosyası yükleyebilirsiniz.',
      variant: 'error',
    })

    const readAsDataURL = FileReader.prototype.readAsDataURL
    let finishFileRead!: () => void
    const fileRead = new Promise<void>((resolve) => {
      finishFileRead = resolve
    })
    vi.spyOn(FileReader.prototype, 'readAsDataURL').mockImplementation(function (
      this: FileReader,
      file: Blob,
    ) {
      this.addEventListener('load', finishFileRead, { once: true })
      readAsDataURL.call(this, file)
    })
    fireEvent.change(fileInput, {
      target: { files: [new File(['pdf bytes'], 'sicil.pdf', { type: 'application/pdf' })] },
    })
    await fileRead
    await screen.findByText('Seçilen dosya: sicil.pdf')
    fireEvent.change(screen.getByLabelText('Değerlendiren İş Yeri Yetkilisi / Amir Adı *'), {
      target: { value: 'Ayşe Yılmaz' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Kaydet ve Sisteme Aktar' }))

    await waitFor(() => {
      expect(post).toHaveBeenCalledWith(
        '/academic/evaluations/internship-1/manual-evaluation',
        expect.objectContaining({
          employerName: 'Ayşe Yılmaz',
          scannedPdfBase64: 'data:application/pdf;base64,cGRmIGJ5dGVz',
        }),
      )
    })
  })

  it('disables revision on COMPLETED and requires overrideReason when overriding an active evaluation (D8 & IMAS-021)', async () => {
    mockEvaluationReads(
      evaluationDetail(
        {
          method: 'DIGITAL',
          employerName: 'Existing Supervisor',
          grades: {},
          submittedAt: null,
        },
        'COMPLETED',
      ),
    )
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Değerlendir' }))
    expect(await screen.findByText('Existing Supervisor')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Düzeltme İste' })).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: 'Elden Sicil Fişi Yükle' }))
    fireEvent.change(screen.getByLabelText('Değerlendiren İş Yeri Yetkilisi / Amir Adı *'), {
      target: { value: 'Ayşe Yılmaz' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Kaydet ve Sisteme Aktar' }))

    expect(mockToast.addToast).toHaveBeenLastCalledWith(
      expect.objectContaining({ title: 'Eksik Gerekçe', variant: 'error' }),
    )
  })
})
