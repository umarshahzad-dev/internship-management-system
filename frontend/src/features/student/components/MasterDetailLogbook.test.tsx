import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ExpectedWorkingDay } from '../types'
import { MasterDetailLogbook } from './MasterDetailLogbook'

const mocks = vi.hoisted(() => ({
  createDailyLog: vi.fn(),
  fetchExpectedWorkingDays: vi.fn(),
  submitLogbook: vi.fn(),
  updateDailyLog: vi.fn(),
  addToast: vi.fn(),
}))

vi.mock('../api/logbook', () => ({
  createStudentDailyLog: mocks.createDailyLog,
  fetchStudentExpectedWorkingDays: mocks.fetchExpectedWorkingDays,
  submitStudentLogbook: mocks.submitLogbook,
  updateStudentDailyLog: mocks.updateDailyLog,
}))

vi.mock('../../../components/ui', () => ({
  useToast: () => ({ addToast: mocks.addToast }),
}))

function makeDay(overrides: Partial<ExpectedWorkingDay> = {}): ExpectedWorkingDay {
  return {
    dayNumber: 1,
    date: '2026-06-01',
    id: null,
    isFilled: false,
    isRevisionFlagged: false,
    revisionNote: null,
    department: null,
    content: '',
    attachmentStorageKey: null,
    attachmentUrl: null,
    ...overrides,
  }
}

function renderLogbook(
  status = 'ONGOING',
  days: ExpectedWorkingDay[] = [makeDay()],
  onSubmitted = vi.fn(),
) {
  mocks.fetchExpectedWorkingDays.mockResolvedValueOnce(days)
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })

  return {
    ...render(
      <QueryClientProvider client={queryClient}>
        <MasterDetailLogbook
          internshipId="internship-1"
          status={status}
          onSubmitted={onSubmitted}
        />
      </QueryClientProvider>,
    ),
    queryClient,
    onSubmitted,
  }
}

describe('MasterDetailLogbook', () => {
  beforeEach(() => {
    mocks.createDailyLog.mockReset().mockResolvedValue(undefined)
    mocks.fetchExpectedWorkingDays.mockReset().mockResolvedValue([makeDay()])
    mocks.submitLogbook.mockReset().mockResolvedValue(undefined)
    mocks.updateDailyLog.mockReset().mockResolvedValue(undefined)
    mocks.addToast.mockReset()
  })

  it('shows the existing loading and empty-day states', async () => {
    mocks.fetchExpectedWorkingDays
      .mockReset()
      .mockReturnValueOnce(new Promise(() => {}))
    const loading = renderLogbook()
    expect(screen.getByText('Staj defteri ve günleri yükleniyor...')).toBeVisible()
    loading.unmount()

    mocks.fetchExpectedWorkingDays.mockReset().mockResolvedValueOnce([])
    renderLogbook()
    expect(await screen.findByRole('heading', { name: 'Geçersiz Tarih Aralığı' })).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Defteri Komisyona Gönder' })).toBeNull()
  })

  it('allows editing all ongoing days but only revision-flagged days in revision status', async () => {
    const days = [
      makeDay({ dayNumber: 1, date: '2026-06-01' }),
      makeDay({
        dayNumber: 2,
        date: '2026-06-02',
        isRevisionFlagged: true,
        revisionNote: 'Ayrıntı ekleyiniz.',
      }),
    ]
    const { rerender } = renderLogbook('REVISION_REQUESTED', days)

    expect(await screen.findByLabelText('Yapılan İşler ve Kazanımlar')).toBeDisabled()
    const flaggedDay = screen.getByRole('button', { name: /2 Haz/ })
    fireEvent.click(flaggedDay)
    expect(await screen.findByLabelText('Yapılan İşler ve Kazanımlar')).toBeEnabled()
    expect(screen.getByText('Ayrıntı ekleyiniz.')).toBeVisible()

    mocks.fetchExpectedWorkingDays.mockResolvedValueOnce([makeDay()])
    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <MasterDetailLogbook internshipId="internship-1" status="COMPLETED" />
      </QueryClientProvider>,
    )
    expect(await screen.findByLabelText('Yapılan İşler ve Kazanımlar')).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Defteri Komisyona Gönder' })).toBeNull()
  })

  it('loads an existing day into the editor after that day is selected from navigation', async () => {
    renderLogbook('ONGOING', [
      makeDay({
        id: 'daily-log-1',
        isFilled: true,
        department: 'Yazılım',
        content: 'Mevcut çalışma kaydı',
      }),
    ])

    const department = await screen.findByLabelText('Çalışılan Departman / Birim')
    const content = screen.getByLabelText('Yapılan İşler ve Kazanımlar')
    expect(department).toHaveValue('')
    expect(content).toHaveValue('')

    fireEvent.click(screen.getByRole('button', { name: /1 Haz/ }))

    expect(department).toHaveValue('Yazılım')
    expect(content).toHaveValue('Mevcut çalışma kaydı')
  })

  it('updates an existing log using trimmed FormData values and the selected file', async () => {
    const day = makeDay({ dayNumber: 1, date: '2026-06-01', id: 'daily-log-1' })
    const { container } = renderLogbook('ONGOING', [day])

    await screen.findByLabelText('Yapılan İşler ve Kazanımlar')
    fireEvent.change(screen.getByLabelText('Çalışılan Departman / Birim'), {
      target: { value: '  Ar-Ge  ' },
    })
    fireEvent.change(screen.getByLabelText('Yapılan İşler ve Kazanımlar'), {
      target: { value: '  Test çalışması tamamlandı.  ' },
    })
    const file = new File(['attachment'], 'evidence.pdf', { type: 'application/pdf' })
    const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]')
    expect(fileInput).not.toBeNull()
    fireEvent.change(fileInput!, { target: { files: [file] } })
    fireEvent.click(screen.getByRole('button', { name: 'Günü Kaydet' }))

    await waitFor(() => expect(mocks.updateDailyLog).toHaveBeenCalledOnce())
    expect(mocks.updateDailyLog).toHaveBeenCalledWith('daily-log-1', expect.any(FormData))
    const formData = mocks.updateDailyLog.mock.calls[0][1] as FormData
    expect(formData.get('date')).toBe('2026-06-01')
    expect(formData.get('department')).toBe('Ar-Ge')
    expect(formData.get('content')).toBe('Test çalışması tamamlandı.')
    expect(formData.get('file')).toMatchObject({ name: 'evidence.pdf' })
    expect(mocks.createDailyLog).not.toHaveBeenCalled()
    expect(mocks.addToast).toHaveBeenCalledWith({
      variant: 'success',
      title: 'Günlük başarıyla kaydedildi.',
    })
  })

  it('creates a log without an existing record id', async () => {
    renderLogbook('ONGOING', [makeDay({ date: '2026-06-03' })])

    await screen.findByLabelText('Yapılan İşler ve Kazanımlar')
    fireEvent.change(screen.getByLabelText('Yapılan İşler ve Kazanımlar'), {
      target: { value: 'Yeni günlük içerik' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Günü Kaydet' }))

    await waitFor(() => expect(mocks.createDailyLog).toHaveBeenCalledOnce())
    expect(mocks.createDailyLog).toHaveBeenCalledWith('internship-1', expect.any(FormData))
    expect(mocks.updateDailyLog).not.toHaveBeenCalled()
    expect((mocks.createDailyLog.mock.calls[0][1] as FormData).get('content')).toBe(
      'Yeni günlük içerik',
    )
  })

  it('refetches saved days before invalidating the internship query', async () => {
    const { queryClient } = renderLogbook('ONGOING', [makeDay({ date: '2026-06-04' })])
    const fetchCountsAtInvalidation: number[] = []
    vi.spyOn(queryClient, 'invalidateQueries').mockImplementation(async () => {
      fetchCountsAtInvalidation.push(mocks.fetchExpectedWorkingDays.mock.calls.length)
    })

    await screen.findByLabelText('Yapılan İşler ve Kazanımlar')
    fireEvent.change(screen.getByLabelText('Yapılan İşler ve Kazanımlar'), {
      target: { value: 'Yeni kayıt' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Günü Kaydet' }))

    await waitFor(() => expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['student', 'internship', 'internship-1'],
    }))
    expect(fetchCountsAtInvalidation).toEqual([2])
  })

  it('keeps the existing 5 MB file limit and reports its validation message', async () => {
    const { container } = renderLogbook()
    await screen.findByLabelText('Yapılan İşler ve Kazanımlar')

    const oversizedFile = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'large.pdf', {
      type: 'application/pdf',
    })
    const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]')
    expect(fileInput).not.toBeNull()
    fireEvent.change(fileInput!, { target: { files: [oversizedFile] } })
    fireEvent.change(screen.getByLabelText('Yapılan İşler ve Kazanımlar'), {
      target: { value: 'Dosya boyutu denetimi' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Günü Kaydet' }))

    await waitFor(() => expect(mocks.addToast).toHaveBeenCalledWith({
      variant: 'error',
      title: 'Dosya boyutu en fazla 5MB olabilir.',
    }))
    expect(mocks.createDailyLog).not.toHaveBeenCalled()
    expect(mocks.updateDailyLog).not.toHaveBeenCalled()
  })

  it('keeps the existing save failure toast and does not invalidate the internship query', async () => {
    const { queryClient } = renderLogbook('ONGOING', [makeDay({ id: 'daily-log-2' })])
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    mocks.updateDailyLog.mockRejectedValueOnce(new Error('Kayıt başarısız'))

    await screen.findByLabelText('Yapılan İşler ve Kazanımlar')
    fireEvent.change(screen.getByLabelText('Yapılan İşler ve Kazanımlar'), {
      target: { value: 'Hata durumu denetimi' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Günü Kaydet' }))

    await waitFor(() => expect(mocks.addToast).toHaveBeenCalledWith({
      variant: 'error',
      title: 'Kayıt başarısız',
    }))
    expect(invalidate).not.toHaveBeenCalled()
  })

  it('keeps the existing logbook submission failure feedback', async () => {
    mocks.submitLogbook.mockRejectedValueOnce(new Error('Teslim başarısız'))
    renderLogbook('ONGOING', [makeDay({ isFilled: true })])

    fireEvent.click(await screen.findByRole('button', { name: 'Defteri Komisyona Gönder' }))
    const dialog = await screen.findByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Evet, Teslim Et' }))

    await waitFor(() => expect(mocks.addToast).toHaveBeenCalledWith({
      variant: 'error',
      title: 'Teslim başarısız',
    }))
    expect(screen.getByRole('dialog')).toBeVisible()
  })

  it('requires every day before submission and confirms before submitting the logbook', async () => {
    const days = [
      makeDay({ dayNumber: 1, date: '2026-06-01', isFilled: true }),
      makeDay({ dayNumber: 2, date: '2026-06-02', isFilled: false }),
    ]
    const onSubmitted = vi.fn()
    renderLogbook('ONGOING', days, onSubmitted)

    const submit = await screen.findByRole('button', { name: 'Defteri Komisyona Gönder' })
    expect(submit).toBeDisabled()
    expect(screen.getByText('Tamamlanan: 1/2')).toBeVisible()
    expect(mocks.submitLogbook).not.toHaveBeenCalled()
  })

  it('submits all filled days after confirmation and invokes the existing callback', async () => {
    const onSubmitted = vi.fn()
    renderLogbook(
      'ONGOING',
      [makeDay({ dayNumber: 1, date: '2026-06-01', isFilled: true })],
      onSubmitted,
    )

    fireEvent.click(await screen.findByRole('button', { name: 'Defteri Komisyona Gönder' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(/günlük kayıtları kilitlenecek/)).toBeVisible()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Evet, Teslim Et' }))

    await waitFor(() => expect(mocks.submitLogbook).toHaveBeenCalledWith('internship-1'))
    expect(onSubmitted).toHaveBeenCalledOnce()
    expect(mocks.addToast).toHaveBeenCalledWith({
      variant: 'success',
      title: 'Staj defteriniz komisyona başarıyla teslim edildi!',
    })
  })
})
