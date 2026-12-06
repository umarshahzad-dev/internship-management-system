import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as applicationApi from '../api/application'
import type { StudentInternshipDetail } from '../types'
import { ToastProvider } from '../../../components/ui'
import { ApplyWizard } from './ApplyWizard'

function CurrentPath() {
  const location = useLocation()
  return <output aria-label="current path">{location.pathname}</output>
}

function renderWizard(existingInternshipId?: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter initialEntries={['/student/apply']}>
          <ApplyWizard existingInternshipId={existingInternshipId} />
          <CurrentPath />
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  )
}

describe('ApplyWizard', () => {
  beforeEach(() => {
    vi.spyOn(applicationApi, 'fetchStudentCompanies').mockResolvedValue([
      {
        id: 'company-1',
        name: 'Example Ltd',
        taxNumber: '1234567890',
        sgkNumber: null,
        city: 'Konya',
        address: 'Meram',
        industry: 'Software',
        contactPhone: null,
        contactEmail: 'hr@example.test',
        website: null,
        isVerified: true,
      },
    ])
    vi.spyOn(applicationApi, 'fetchStudentApplicationCalendar').mockResolvedValue({
      holidays: [],
      activeWindow: {
        termName: '2025–2026 Bahar',
        applicationStart: '2026-01-01',
        applicationEnd: '2026-05-31',
        internshipStart: '2026-06-01',
        internshipEnd: '2026-08-31',
      },
    })
    vi.spyOn(applicationApi, 'fetchStudentApplicationDocumentTypes').mockResolvedValue([])
    vi.spyOn(applicationApi, 'fetchStudentApplicationProfile').mockResolvedValue({
      minInternshipDays: 1,
      maxInternshipDays: 60,
    })
    vi.spyOn(applicationApi, 'fetchStudentApplicationInternship').mockResolvedValue({
      id: 'internship-revision',
      status: 'REVISION_REQUESTED',
      academicNote: 'Lütfen eksik alanları tamamlayınız.',
      company: { id: 'company-1', name: 'Example Ltd' },
      supervisor: {
        fullName: 'Ada Supervisor',
        branch: 'Yazılım',
        title: 'Engineer',
        email: 'supervisor@example.test',
      },
      startDate: '2026-06-01',
      endDate: '2026-06-10',
      scope: ['SOFTWARE'],
      scopeOtherNote: null,
      isRemote: false,
      isPaidInternship: true,
      documents: [],
    } as unknown as StudentInternshipDetail)
  })

  afterEach(() => vi.restoreAllMocks())

  it('creates a draft before submitting a new application and then returns to the dashboard', async () => {
    const createDraft = vi
      .spyOn(applicationApi, 'createStudentApplicationDraft')
      .mockResolvedValue({ id: 'draft-1' })
    const submitApplication = vi
      .spyOn(applicationApi, 'submitStudentApplication')
      .mockResolvedValue({})

    renderWizard()

    await screen.findByText('Example Ltd')
    fireEvent.click(screen.getByRole('button', { name: /Example Ltd/ }))
    fireEvent.change(screen.getByPlaceholderText('Örn: Dr. Ahmet Yılmaz'), {
      target: { value: 'Ada Supervisor' },
    })
    fireEvent.change(screen.getByPlaceholderText('Örn: Kıdemli Yazılım Mühendisi'), {
      target: { value: 'Engineer' },
    })
    fireEvent.change(screen.getByPlaceholderText('ahmet@firma.example'), {
      target: { value: 'supervisor@example.test' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'İleri' }))

    const dates = document.querySelectorAll<HTMLInputElement>('input[type="date"]')
    fireEvent.change(dates[0], { target: { value: '2026-06-01' } })
    fireEvent.change(dates[1], { target: { value: '2026-06-10' } })
    fireEvent.click(screen.getByRole('button', { name: 'İleri' }))
    expect(await screen.findByText('Adım 3: Zorunlu ve Ek Belgeler')).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: 'Başvuruyu Tamamla & Gönder' }))

    await waitFor(() => {
      expect(createDraft).toHaveBeenCalledWith({
        supervisor: {
          fullName: 'Ada Supervisor',
          branch: 'Yazılım',
          title: 'Engineer',
          email: 'supervisor@example.test',
        },
        startDate: '2026-06-01',
        endDate: '2026-06-10',
        scope: ['SOFTWARE'],
        scopeOtherNote: null,
        isRemote: false,
        companyId: 'company-1',
      })
      expect(submitApplication).toHaveBeenCalledWith('draft-1')
    })
    expect(createDraft.mock.invocationCallOrder[0]).toBeLessThan(
      submitApplication.mock.invocationCallOrder[0],
    )
    await waitFor(() => {
      expect(screen.getByLabelText('current path')).toHaveTextContent('/student/dashboard')
    })
    expect(await screen.findByText('Staj başvurunuz başarıyla komisyona iletildi!')).toBeVisible()
  })

  it('requires a saved draft before uploading the first document', async () => {
    vi.spyOn(applicationApi, 'fetchStudentApplicationDocumentTypes').mockResolvedValue([
      {
        id: 'required-document',
        name: 'Zorunlu Belge',
        description: 'Başvuru eki',
        isRequired: true,
        source: 'EXTERNAL_UPLOAD',
      },
    ])
    const saveDraft = vi
      .spyOn(applicationApi, 'saveStudentApplicationDraft')
      .mockResolvedValue({ id: 'draft-for-upload' })
    const uploadDocument = vi
      .spyOn(applicationApi, 'uploadStudentApplicationDocument')
      .mockResolvedValue({})

    const { container } = renderWizard()

    await screen.findByText('Example Ltd')
    fireEvent.click(screen.getByRole('button', { name: /Example Ltd/ }))
    fireEvent.change(screen.getByPlaceholderText('Örn: Dr. Ahmet Yılmaz'), {
      target: { value: 'Ada Supervisor' },
    })
    fireEvent.change(screen.getByPlaceholderText('Örn: Kıdemli Yazılım Mühendisi'), {
      target: { value: 'Engineer' },
    })
    fireEvent.change(screen.getByPlaceholderText('ahmet@firma.example'), {
      target: { value: 'supervisor@example.test' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'İleri' }))

    const dates = container.querySelectorAll<HTMLInputElement>('input[type="date"]')
    fireEvent.change(dates[0], { target: { value: '2026-06-01' } })
    fireEvent.change(dates[1], { target: { value: '2026-06-10' } })
    fireEvent.click(screen.getByRole('button', { name: 'İleri' }))

    expect(
      await screen.findByText(/Evrak yükleyebilmek için lütfen önce/),
    ).toBeVisible()
    expect(container.querySelector('input[type="file"]')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Taslak Olarak Kaydet' }))
    expect(await screen.findByText('Başvuru taslağı kaydedildi.')).toBeVisible()
    const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]')
    expect(fileInput).not.toBeNull()
    fireEvent.change(fileInput!, {
      target: { files: [new File(['document'], 'application.pdf', { type: 'application/pdf' })] },
    })

    await waitFor(() => {
      expect(saveDraft).toHaveBeenCalledWith(null, {
        isRemote: false,
        isPaidInternship: true,
        supervisor: {
          fullName: 'Ada Supervisor',
          branch: 'Yazılım',
          title: 'Engineer',
          email: 'supervisor@example.test',
        },
        startDate: '2026-06-01',
        endDate: '2026-06-10',
        scope: ['SOFTWARE'],
        companyId: 'company-1',
      })
      expect(uploadDocument).toHaveBeenCalledWith(
        'draft-for-upload',
        'required-document',
        expect.objectContaining({ name: 'application.pdf', type: 'application/pdf' }),
      )
    })
    expect(saveDraft.mock.invocationCallOrder[0]).toBeLessThan(
      uploadDocument.mock.invocationCallOrder[0],
    )
    expect(await screen.findByText('Belge başarıyla yüklendi.')).toBeVisible()
  })

  it('opens a revision request on the document step and disables submission until required documents exist', async () => {
    vi.spyOn(applicationApi, 'fetchStudentApplicationDocumentTypes').mockResolvedValue([
      {
        id: 'required-document',
        name: 'Zorunlu Belge',
        description: 'Başvuru eki',
        isRequired: true,
        source: 'EXTERNAL_UPLOAD',
      },
    ])

    renderWizard('internship-revision')

    expect(await screen.findByText('Komisyon Düzeltme / Revizyon Talebi')).toBeVisible()
    expect(await screen.findByText('Lütfen eksik alanları tamamlayınız.')).toBeVisible()
    expect(await screen.findByText('Adım 3: Zorunlu ve Ek Belgeler')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Başvuruyu Tamamla & Gönder' })).toBeDisabled()
    expect(applicationApi.fetchStudentApplicationInternship).toHaveBeenCalledWith(
      'internship-revision',
    )
  })

  it('hydrates the existing revision fields before saving its draft', async () => {
    const saveDraft = vi
      .spyOn(applicationApi, 'saveStudentApplicationDraft')
      .mockResolvedValue({ id: 'internship-revision' })

    renderWizard('internship-revision')

    expect(await screen.findByText('Lütfen eksik alanları tamamlayınız.')).toBeVisible()
    expect(await screen.findByText('Adım 3: Zorunlu ve Ek Belgeler')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Geri' }))
    await waitFor(() => {
      const dates = document.querySelectorAll<HTMLInputElement>('input[type="date"]')
      expect(dates[0]).toHaveValue('2026-06-01')
      expect(dates[1]).toHaveValue('2026-06-10')
    })
    fireEvent.click(screen.getByRole('button', { name: 'Geri' }))
    await waitFor(() => {
      expect(screen.getByPlaceholderText('Örn: Dr. Ahmet Yılmaz')).toHaveValue('Ada Supervisor')
    })
    fireEvent.click(screen.getByRole('button', { name: 'Taslak Olarak Kaydet' }))

    await waitFor(() => {
      expect(saveDraft).toHaveBeenCalledWith('internship-revision', {
        supervisor: {
          fullName: 'Ada Supervisor',
          branch: 'Yazılım',
          title: 'Engineer',
          email: 'supervisor@example.test',
        },
        startDate: '2026-06-01',
        endDate: '2026-06-10',
        scope: ['SOFTWARE'],
        isRemote: false,
        isPaidInternship: true,
        companyId: 'company-1',
      })
    })
  })

  it('saves the currently filled draft fields and keeps the returned draft available', async () => {
    const saveDraft = vi
      .spyOn(applicationApi, 'saveStudentApplicationDraft')
      .mockResolvedValue({ id: 'draft-saved' })

    renderWizard()
    fireEvent.click(screen.getByRole('button', { name: 'Taslak Olarak Kaydet' }))

    await waitFor(() => {
      expect(saveDraft).toHaveBeenCalledWith(null, {
        isRemote: false,
        isPaidInternship: true,
        scope: ['SOFTWARE'],
      })
    })
    expect(await screen.findByText('Başvuru taslağı kaydedildi.')).toBeVisible()
  })

  it('uploads an external document for an existing revision application', async () => {
    vi.spyOn(applicationApi, 'fetchStudentApplicationDocumentTypes').mockResolvedValue([
      {
        id: 'required-document',
        name: 'Zorunlu Belge',
        isRequired: true,
        source: 'EXTERNAL_UPLOAD',
      },
    ])
    const uploadDocument = vi
      .spyOn(applicationApi, 'uploadStudentApplicationDocument')
      .mockResolvedValue({})

    const { container } = renderWizard('internship-revision')
    expect(await screen.findByText('Komisyon Düzeltme / Revizyon Talebi')).toBeVisible()
    expect(await screen.findByText('Adım 3: Zorunlu ve Ek Belgeler')).toBeVisible()
    const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]')
    expect(fileInput).not.toBeNull()
    fireEvent.change(fileInput!, {
      target: { files: [new File(['document'], 'application.pdf', { type: 'application/pdf' })] },
    })

    await waitFor(() => {
      expect(uploadDocument).toHaveBeenCalledWith(
        'internship-revision',
        'required-document',
        expect.objectContaining({ name: 'application.pdf', type: 'application/pdf' }),
      )
    })
    expect(await screen.findByText('Belge başarıyla yüklendi.')).toBeVisible()
  })

  it('deletes the currently uploaded document from a revision application', async () => {
    vi.spyOn(applicationApi, 'fetchStudentApplicationDocumentTypes').mockResolvedValue([
      {
        id: 'required-document',
        name: 'Zorunlu Belge',
        isRequired: true,
        source: 'EXTERNAL_UPLOAD',
      },
    ])
    vi.spyOn(applicationApi, 'fetchStudentApplicationInternship').mockResolvedValue({
      id: 'internship-revision',
      status: 'REVISION_REQUESTED',
      academicNote: 'Lütfen eksik alanları tamamlayınız.',
      company: { id: 'company-1', name: 'Example Ltd' },
      supervisor: { fullName: 'Ada', branch: 'Yazılım', title: 'Engineer', email: 'ada@example.test' },
      startDate: '2026-06-01',
      endDate: '2026-06-10',
      scope: ['SOFTWARE'],
      scopeOtherNote: null,
      isRemote: false,
      isPaidInternship: true,
      documents: [
        {
          id: 'document-1',
          documentTypeId: 'required-document',
          documentTypeName: 'Zorunlu Belge',
          filePath: 'application/document-1.pdf',
          originalFilename: 'application.pdf',
          versionNumber: 1,
          status: 'PENDING',
          uploadedAt: '2026-06-01T10:00:00.000Z',
        },
      ],
    } as unknown as StudentInternshipDetail)
    const deleteDocument = vi
      .spyOn(applicationApi, 'deleteStudentApplicationDocument')
      .mockResolvedValue({} as never)

    renderWizard('internship-revision')

    expect(await screen.findByText('application.pdf (v1)')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Sil' }))

    await waitFor(() => {
      expect(deleteDocument).toHaveBeenCalledWith('internship-revision', 'document-1')
    })
    expect(await screen.findByText('Belge silindi.')).toBeVisible()
  })

  it('keeps the user on the schedule step and disables Next for dates outside the active term', async () => {
    const createDraft = vi
      .spyOn(applicationApi, 'createStudentApplicationDraft')
      .mockResolvedValue({ id: 'draft-outside-term' })

    renderWizard()

    await screen.findByText('Example Ltd')
    fireEvent.click(screen.getByRole('button', { name: /Example Ltd/ }))
    fireEvent.change(screen.getByPlaceholderText('Örn: Dr. Ahmet Yılmaz'), {
      target: { value: 'Ada Supervisor' },
    })
    fireEvent.change(screen.getByPlaceholderText('Örn: Kıdemli Yazılım Mühendisi'), {
      target: { value: 'Engineer' },
    })
    fireEvent.change(screen.getByPlaceholderText('ahmet@firma.example'), {
      target: { value: 'supervisor@example.test' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'İleri' }))

    const dates = document.querySelectorAll<HTMLInputElement>('input[type="date"]')
    fireEvent.change(dates[0], { target: { value: '2026-05-25' } })
    fireEvent.change(dates[1], { target: { value: '2026-06-10' } })
    const nextButton = screen.getByRole('button', { name: 'İleri' })
    expect(nextButton).toBeDisabled()
    fireEvent.click(nextButton)

    expect(
      screen.getByText(/Seçilen staj tarihleri, aktif akademik dönemin staj tarih aralığı/),
    ).toBeVisible()
    expect(screen.getByText('Adım 2: Staj Tarihleri ve Kapsamı')).toBeVisible()
    expect(screen.queryByText('Adım 3: Zorunlu ve Ek Belgeler')).not.toBeInTheDocument()
    expect(createDraft).not.toHaveBeenCalled()
  })
})
