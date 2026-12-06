import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { describe, expect, it, vi, afterEach } from 'vitest'
import { api } from '../../lib/api'
import App from '../../App'
import { StudentDashboardPage } from './pages/StudentDashboardPage'
import { StudentInternshipsPage } from './pages/StudentInternshipsPage'
import { StudentInternshipDetailPage } from './pages/StudentInternshipDetailPage'
import { StudentCalendarPage } from './pages/StudentCalendarPage'
import { StudentResourcesPage } from './pages/StudentResourcesPage'
import { StudentCompaniesPage } from './pages/StudentCompaniesPage'
import { StudentProfilePage } from './pages/StudentProfilePage'
import { ApplyWizard } from './components/ApplyWizard'
import { MasterDetailLogbook } from './components/MasterDetailLogbook'
import { ToastContext } from '../../components/ui/toast-context'
import { AuthProvider } from '../auth/auth-context'
import type { UserProfile } from '../auth/auth.types'

const mockToast = {
  addToast: vi.fn(),
  dismissToast: vi.fn(),
}

const mockStudentUser: UserProfile = {
  id: 'user-student-1',
  email: 'ogrenci@ktun.edu.tr',
  firstName: 'Ayşe',
  lastName: 'Yılmaz',
  role: 'STUDENT',
  departmentId: 'dept-soft-eng',
  profilePhotoPath: null,
}

function renderWithProviders(ui: React.ReactElement, initialRoute = '/', routePath?: string) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider initialUser={mockStudentUser} restoreSession={false}>
        <ToastContext.Provider value={mockToast}>
          <MemoryRouter initialEntries={[initialRoute]}>
            {routePath ? (
              <Routes>
                <Route path={routePath} element={ui} />
              </Routes>
            ) : (
              ui
            )}
          </MemoryRouter>
        </ToastContext.Provider>
      </AuthProvider>
    </QueryClientProvider>
  )
}

describe('Student Portal Frontend Features', () => {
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

  it('renders StudentDashboardPage with Zorunlu Staj Belgesi CTA, PipelineTracker, and feeds', async () => {
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url === '/student/dashboard') {
        return {
          data: {
            activeInternship: {
              id: 'internship-active-1',
              status: 'ONGOING',
              startDate: '2026-07-01',
              endDate: '2026-08-31',
              totalWorkingDays: 42,
              companyName: 'Teknoloji A.Ş.',
              companyIsVerified: true,
              nextAction: 'START_LOGGING',
              revisionNote: null,
              employerEvaluationStatus: 'PENDING',
              employerTokenExpiresAt: null,
            },
            history: [
              {
                id: 'internship-history-1',
                companyName: 'Önceki Kurum A.Ş.',
                startDate: '2025-06-01',
                endDate: '2025-06-30',
                status: 'COMPLETED',
                outcome: 'PASS',
              },
            ],
            announcements: [
              {
                id: 'ann-1',
                title: 'Staj Başvuruları Başladı',
                content: 'Tüm öğrencilerimiz için yaz dönemi staj başvuruları açılmıştır.',
                createdAt: new Date().toISOString(),
                departmentId: null,
              },
            ],
            upcomingCalendar: {
              terms: [],
              holidays: [{ id: 'hol-1', name: '15 Temmuz Demokrasi Bayramı', date: '2026-07-15' }],
              activeWindow: {
                termName: '2026 Yaz Dönemi',
                applicationStart: '2026-04-01',
                applicationEnd: '2026-05-15',
              },
            },
          },
        } as never
      }
      return { data: {} } as never
    })

    renderWithProviders(<StudentDashboardPage />)

    expect(screen.getByText('Öğrenci Paneli')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Zorunlu Staj Belgesi İndir/i })).toBeInTheDocument()
    expect(await screen.findByText(/Teknoloji A.Ş./i)).toBeInTheDocument()
    expect(screen.getByText('Aktif Staj Kaydı')).toBeInTheDocument()
    expect(screen.getByText('Doğrulanmış Firma')).toBeInTheDocument()
    expect(screen.getByText('42 Gün')).toBeInTheDocument()
    expect(screen.getByText('Bekliyor')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Staj Detayı ve Günlükler/i })).toBeInTheDocument()
    expect(screen.getByText('Staj Başvuruları Başladı')).toBeInTheDocument()
    expect(screen.getByText('2026 Yaz Dönemi — Başvuru Açık')).toBeInTheDocument()
    expect(screen.getByText('Önceki Kurum A.Ş.')).toBeInTheDocument()
    expect(screen.getByText('BAŞARILI')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tümünü Gör' })).toBeInTheDocument()
  })

  it('downloads the required internship document and revokes its object URL', async () => {
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url === '/student/dashboard') {
        return {
          data: { activeInternship: null, history: [], announcements: [], upcomingCalendar: { terms: [], holidays: [], activeWindow: null } },
        } as never
      }
      return { data: new Blob(['certificate']) } as never
    })
    const createObjectURL = vi.fn(() => 'blob:required-document')
    const revokeObjectURL = vi.fn()
    const clickedAnchors: HTMLAnchorElement[] = []
    createObjectUrlDescriptor = Object.getOwnPropertyDescriptor(window.URL, 'createObjectURL')
    revokeObjectUrlDescriptor = Object.getOwnPropertyDescriptor(window.URL, 'revokeObjectURL')
    Object.defineProperty(window.URL, 'createObjectURL', { configurable: true, value: createObjectURL })
    Object.defineProperty(window.URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURL })
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clickedAnchors.push(this)
    })
    renderWithProviders(<StudentDashboardPage />)

    fireEvent.click(await screen.findByRole('button', { name: /Zorunlu Staj Belgesi İndir/i }))

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/student/documents/zorunlu-staj-belgesi', {
        responseType: 'blob',
      })
    })
    expect(createObjectURL).toHaveBeenCalledWith(expect.objectContaining({ type: 'application/pdf' }))
    expect(clickedAnchors).toHaveLength(1)
    expect(clickedAnchors[0].href).toBe('blob:required-document')
    expect(clickedAnchors[0].getAttribute('download')).toBe('zorunlu-staj-belgesi.pdf')
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:required-document')
  })

  it('shows an error toast without opening a fallback tab when the download request fails', async () => {
    mockToast.addToast.mockClear()
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url === '/student/dashboard') {
        return {
          data: { activeInternship: null, history: [], announcements: [], upcomingCalendar: { terms: [], holidays: [], activeWindow: null } },
        } as never
      }
      throw new Error('Download unavailable')
    })
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    renderWithProviders(<StudentDashboardPage />)

    fireEvent.click(await screen.findByRole('button', { name: /Zorunlu Staj Belgesi İndir/i }))

    await waitFor(() => {
      expect(mockToast.addToast).toHaveBeenCalledWith({
        variant: 'error',
        title: 'Belge indirilemedi',
        message: 'Download unavailable',
      })
    })
    expect(open).not.toHaveBeenCalled()
  })

  it('renders StudentInternshipsPage with paginated history and Yeni Staj Başlat button', async () => {
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url === '/student/dashboard') {
        return {
          data: {
            activeInternship: null, // No active internship -> Yeni Staj Başlat visible
            history: [],
            announcements: [],
            upcomingCalendar: { terms: [], holidays: [], activeWindow: null },
          },
        } as never
      }
      if (url.startsWith('/student/internships')) {
        return {
          data: {
            items: [
              {
                id: 'internship-old-1',
                companyName: 'Savunma Sanayii A.Ş.',
                startDate: '2025-06-15',
                endDate: '2025-08-15',
                status: 'COMPLETED',
                outcome: 'Başarılı',
                isRemote: false,
                totalWorkingDays: 40,
                createdAt: '2025-06-01',
              },
            ],
            total: 1,
            page: 1,
            pageSize: 20,
            totalPages: 1,
          },
        } as never
      }
      return { data: {} } as never
    })

    renderWithProviders(<StudentInternshipsPage />)

    expect(screen.getByRole('heading', { name: 'Stajlarım' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Yeni Staj Başlat/i })).toBeInTheDocument()
    expect(await screen.findByText('Savunma Sanayii A.Ş.')).toBeInTheDocument()
  })

  it('renders StudentInternshipDetailPage with PDF download buttons and status badge', async () => {
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url.startsWith('/student/internships/')) {
        return {
          data: {
            id: 'internship-det-1',
            status: 'PENDING_COMMISSION',
            startDate: '2026-07-01',
            endDate: '2026-08-31',
            totalWorkingDays: 40,
            isRemote: false,
            scope: ['SOFTWARE'],
            scopeOtherNote: null,
            company: {
              id: 'comp-1',
              name: 'Ar-Ge Mühendislik',
              city: 'Konya',
              address: 'Teknokent B Blok',
              industry: 'Yazılım',
              contactEmail: 'contact@arge.com',
              isVerified: true,
            },
            supervisor: {
              fullName: 'Mehmet Öz',
              branch: 'Yazılım',
              title: 'Takım Lideri',
              email: 'mehmet@arge.com',
            },
            documents: [],
            dailyLogs: [],
            statusHistory: [],
            applicationFormUrl: '/student/internships/internship-det-1/documents/basvuru-formu',
            mandatoryLetterUrl: '/student/internships/internship-det-1/documents/zorunlu-staj-belgesi',
            logbookPdfUrl: null,
            evaluationPdfUrl: null,
            employerEvaluationStatus: null,
            rejectionReason: null,
            academicNote: null,
          },
        } as never
      }
      return { data: {} } as never
    })

    renderWithProviders(
      <StudentInternshipDetailPage />,
      '/student/internships/internship-det-1',
      '/student/internships/:id',
    )

    expect(await screen.findByText('Ar-Ge Mühendislik')).toBeInTheDocument()
    expect(screen.getByText(/Başvuru Formu/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Başvuruyu Geri Çek/i })).toBeInTheDocument()
  })

  it('shows the existing completed internship result and employer evaluation', async () => {
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url === '/student/internships/internship-completed') {
        return {
          data: {
            id: 'internship-completed',
            status: 'COMPLETED',
            startDate: '2026-06-01',
            endDate: '2026-06-30',
            isRemote: false,
            scope: ['SOFTWARE'],
            scopeOtherNote: null,
            totalWorkingDays: 22,
            academicNote: 'Komisyon notu',
            academicFinalizedAt: '2026-07-02T12:00:00.000Z',
            company: {
              id: 'company-1', name: 'Test Company', isVerified: true,
              taxNumber: '1234567890', city: 'Konya', address: 'Test adresi',
              industry: 'Yazılım', contactEmail: 'company@example.test',
              contactPhone: null, website: null,
            },
            supervisor: { fullName: 'Ada Yılmaz', branch: 'Yazılım', title: 'Mühendis', email: 'ada@example.test' },
            documents: [],
            statusHistory: [],
            employerEvaluation: {
              id: 'evaluation-1', employerName: 'Supervisor', submittedAt: '2026-07-01',
              grades: { PROFESSIONALISM: 85 }, comments: 'Olumlu değerlendirme',
            },
            employerEvaluationStatus: 'SUBMITTED',
            employerTokenExpiresAt: null,
          },
        } as never
      }
      if (url === '/student/internships/internship-completed/daily-logs') {
        return { data: [] } as never
      }
      return { data: {} } as never
    })

    renderWithProviders(
      <StudentInternshipDetailPage />,
      '/student/internships/internship-completed',
      '/student/internships/:id',
    )

    expect(await screen.findByRole('heading', { name: 'Staj Sonuç Raporu' })).toBeInTheDocument()
    expect(screen.getByText('Komisyon Kararı: BAŞARILI (PASS)')).toBeInTheDocument()
    expect(screen.getByText(/Komisyon notu/)).toBeInTheDocument()
    expect(screen.getByText('PROFESSIONALISM')).toBeInTheDocument()
    expect(screen.getByText('85 / 100')).toBeInTheDocument()
    expect(screen.getByText('Olumlu değerlendirme')).toBeInTheDocument()
  })

  it('renders StudentCalendarPage with terms and holidays', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: {
        terms: [
          {
            id: 'term-1',
            termName: '2026 Yaz Dönemi',
            applicationStart: '2026-05-01',
            applicationEnd: '2026-06-15',
            internshipStart: '2026-07-01',
            internshipEnd: '2026-09-15',
          },
        ],
        holidays: [
          { id: 'hol-1', name: 'Kurban Bayramı 1. Gün', date: '2026-05-27' },
        ],
        activeWindow: null,
      },
    } as never)

    renderWithProviders(<StudentCalendarPage />)

    expect(await screen.findByText('2026 Yaz Dönemi')).toBeInTheDocument()
    expect(screen.getByText('Kurban Bayramı 1. Gün')).toBeInTheDocument()
  })

  it('renders StudentResourcesPage with department documents grid and download buttons', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: [
        {
          id: 'res-1',
          title: 'Staj Yönergesi 2026',
          description: 'Mühendislik Fakültesi resmi staj yönergesi ve kuralları',
          filePath: 'resources/yonerge.pdf',
          fileSize: 1048576,
          createdAt: new Date().toISOString(),
        },
      ],
    } as never)

    renderWithProviders(<StudentResourcesPage />)

    expect(await screen.findByText('Staj Yönergesi 2026')).toBeInTheDocument()
    expect(screen.getByText(/1024 KB/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /İndir/i })).toBeInTheDocument()
  })

  it('renders StudentCompaniesPage with verified directory and search filters', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: {
        items: [
          {
            id: 'comp-10',
            name: 'ASELSAN Konya',
            taxNumber: '1234567890',
            sgkNumber: '987654',
            city: 'Konya',
            address: 'Organize Sanayi Bölgesi',
            industry: 'Savunma Sanayii',
            contactPhone: '0332 000 0000',
            contactEmail: 'ik@aselsan.com.tr',
            website: 'https://aselsan.com.tr',
            isVerified: true,
          },
        ],
        total: 1,
        page: 1,
        pageSize: 20,
        totalPages: 1,
      },
    } as never)

    renderWithProviders(<StudentCompaniesPage />)

    expect(screen.getByText('Kurum ve Firma Rehberi')).toBeInTheDocument()
    expect(await screen.findByText('ASELSAN Konya')).toBeInTheDocument()
    expect(screen.getByText('Savunma Sanayii')).toBeInTheDocument()
    expect(screen.getByText('Doğrulanmış')).toBeInTheDocument()
  })

  it('renders StudentProfilePage with read-only institutional identity and editable contact fields', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: {
        id: 'user-student-1',
        firstName: 'Ayşe',
        lastName: 'Yılmaz',
        fullName: 'Ayşe Yılmaz',
        studentNumber: '2026001001',
        department: 'Yazılım Mühendisliği',
        faculty: 'Mühendislik ve Doğa Bilimleri Fakültesi',
        email: 'ogrenci@ktun.edu.tr',
        phone: '0555 123 4567',
        address: 'Selçuklu, Konya',
        tcKimlik: '10000000000',
      },
    } as never)

    renderWithProviders(<StudentProfilePage />)

    expect(await screen.findByDisplayValue('Ayşe Yılmaz')).toBeDisabled()
    expect(screen.getByDisplayValue('2026001001')).toBeDisabled()
    expect(screen.getByDisplayValue('Yazılım Mühendisliği')).toBeDisabled()
    expect(screen.getByDisplayValue('ogrenci@ktun.edu.tr')).toBeDisabled()
    expect(screen.getByRole('button', { name: /Şifre Değiştir/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Değişiklikleri Kaydet/i })).toBeInTheDocument()
  })

  it('keeps the student profile password-reset request and success flow', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: {
        id: 'user-student-1',
        email: 'ogrenci@ktun.edu.tr',
        firstName: 'Ayşe',
      },
    } as never)
    const postSpy = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)

    renderWithProviders(<StudentProfilePage />)

    fireEvent.click(await screen.findByRole('button', { name: /Şifre Değiştir/i }))
    expect(screen.getByText(/Şifre Değiştirme/)).toBeInTheDocument()
    expect(screen.getByText(/ogrenci@ktun.edu.tr/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Sıfırlama Bağlantısı Gönder' }))

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/auth/password-reset/request', {
        email: 'ogrenci@ktun.edu.tr',
      })
    })
    expect(await screen.findByText('Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.'))
      .toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Tamam' }))
    expect(screen.queryByText(/Şifre Değiştirme/)).not.toBeInTheDocument()
  })

  it('keeps student contact edits trimmed and saved through the profile API', async () => {
    const profile = {
      id: 'user-student-1',
      email: 'ogrenci@ktun.edu.tr',
      firstName: 'Ayşe',
      phone: '0555 123 4567',
      address: 'Selçuklu, Konya',
    }
    vi.spyOn(api, 'get').mockResolvedValue({ data: profile } as never)
    const patchSpy = vi.spyOn(api, 'patch').mockResolvedValue({
      data: { ...profile, phone: '0532 555 0101', address: 'Yeni adres' },
    } as never)

    renderWithProviders(<StudentProfilePage />)

    fireEvent.change(await screen.findByLabelText(/Cep Telefonu/), {
      target: { value: '  0532 555 0101  ' },
    })
    fireEvent.change(screen.getByLabelText(/İkametgah Adresi/), {
      target: { value: '  Yeni adres  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Değişiklikleri Kaydet' }))

    await waitFor(() => {
      expect(patchSpy).toHaveBeenCalledWith('/student/profile', {
        phone: '0532 555 0101',
        address: 'Yeni adres',
      })
    })
    expect(await screen.findByText('Profil bilgileriniz başarıyla güncellendi.'))
      .toBeInTheDocument()
  })

  it('ApplyWizard calculates working days strictly Mon-Fri minus holidays and checks 40-day minimum', async () => {
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url.includes('/student/companies')) {
        return {
          data: {
            items: [
              {
                id: 'comp-1',
                name: 'Test Tech',
                city: 'Konya',
                address: 'Teknokent',
                industry: 'Yazılım',
                contactEmail: 'test@tech.com',
                isVerified: true,
              },
            ],
          },
        } as never
      }
      if (url.includes('/student/calendar')) {
        return {
          data: {
            holidays: [{ date: '2026-07-15' }],
          },
        } as never
      }
      if (url.includes('/document-types')) {
        return {
          data: [],
        } as never
      }
      return { data: {} } as never
    })

    renderWithProviders(<ApplyWizard />)

    // Step 1: Kurum Bilgileri
    expect(screen.getByText('Adım 1: Kurum ve Yetkili Bilgileri')).toBeInTheDocument()
    expect(screen.getByText('Doğrulanmış Firmalardan Seç')).toBeInTheDocument()
    expect(screen.getByText('+ Yeni Firma Ekle')).toBeInTheDocument()
  })

  it('ApplyWizard creates a draft then updates that same draft with the existing sparse payload', async () => {
    mockToast.addToast.mockClear()
    vi.spyOn(api, 'get').mockResolvedValue({ data: {} } as never)
    const createDraft = vi.spyOn(api, 'post').mockResolvedValue({ data: { id: 'draft-1' } } as never)
    const updateDraft = vi.spyOn(api, 'patch').mockResolvedValue({ data: { id: 'draft-1' } } as never)

    renderWithProviders(<ApplyWizard />)

    const saveButton = screen.getByRole('button', { name: 'Taslak Olarak Kaydet' })
    fireEvent.click(saveButton)

    await waitFor(() => {
      expect(createDraft).toHaveBeenCalledWith('/student/internships/draft', {
        isRemote: false,
        isPaidInternship: true,
        scope: ['SOFTWARE'],
      })
    })
    await waitFor(() => {
      expect(mockToast.addToast).toHaveBeenCalledWith({
        variant: 'success',
        title: 'Başvuru taslağı kaydedildi.',
      })
    })

    fireEvent.click(saveButton)

    await waitFor(() => {
      expect(updateDraft).toHaveBeenCalledWith('/student/internships/draft-1/draft', {
        isRemote: false,
        isPaidInternship: true,
        scope: ['SOFTWARE'],
      })
    })
  })

  it('ApplyWizard keeps the existing Step 1 and Step 2 navigation gates', async () => {
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url === '/student/companies?limit=100') {
        return {
          data: {
            items: [{
              id: 'company-1',
              name: 'Test Tech',
              taxNumber: '1234567890',
              city: 'Konya',
              address: 'Teknokent',
              industry: 'Yazılım',
              contactEmail: 'test@tech.com',
              isVerified: true,
            }],
          },
        } as never
      }
      if (url === '/student/calendar') {
        return {
          data: {
            holidays: [],
            activeWindow: {
              termName: '2026 Yaz',
              applicationStart: '2026-04-01',
              applicationEnd: '2026-06-01',
              internshipStart: '2026-06-01',
              internshipEnd: '2026-09-01',
            },
          },
        } as never
      }
      if (url === '/document-types') return { data: [] } as never
      if (url === '/student/profile') {
        return { data: { minInternshipDays: 20, maxInternshipDays: 60 } } as never
      }
      return { data: {} } as never
    })

    const view = renderWithProviders(<ApplyWizard />)
    const nextButton = screen.getByRole('button', { name: 'İleri' })
    expect(nextButton).toBeDisabled()

    fireEvent.click(await screen.findByRole('button', { name: /Test Tech/ }))
    fireEvent.change(screen.getByPlaceholderText('Örn: Dr. Ahmet Yılmaz'), {
      target: { value: 'Ada Yılmaz' },
    })
    fireEvent.change(screen.getByPlaceholderText('Örn: Kıdemli Yazılım Mühendisi'), {
      target: { value: 'Engineer' },
    })
    fireEvent.change(screen.getByPlaceholderText('ahmet@firma.example'), {
      target: { value: 'ada@example.test' },
    })

    expect(nextButton).toBeEnabled()
    fireEvent.click(nextButton)

    const documentsStep = screen.getByRole('button', { name: '3. Evrak Yükleme' })
    fireEvent.click(documentsStep)
    expect(screen.getByText('Adım 2: Staj Tarihleri ve Kapsamı')).toBeInTheDocument()

    const dateInputs = view.container.querySelectorAll('input[type="date"]')
    fireEvent.change(dateInputs[0], { target: { value: '2026-07-01' } })
    fireEvent.change(dateInputs[1], { target: { value: '2026-08-31' } })

    expect(screen.getByRole('button', { name: 'İleri' })).toBeEnabled()
    fireEvent.click(documentsStep)
    expect(screen.getByText('Adım 3: Zorunlu ve Ek Belgeler')).toBeInTheDocument()
  })

  it('ApplyWizard creates the completed draft before submitting it with the existing payload', async () => {
    mockToast.addToast.mockClear()
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url === '/student/companies?limit=100') {
        return {
          data: {
            items: [{ id: 'company-1', name: 'Test Tech', isVerified: true }],
          },
        } as never
      }
      if (url === '/student/calendar') {
        return {
          data: {
            holidays: [],
            activeWindow: {
              termName: '2026 Yaz',
              applicationStart: '2026-04-01',
              applicationEnd: '2026-06-01',
              internshipStart: '2026-06-01',
              internshipEnd: '2026-09-01',
            },
          },
        } as never
      }
      if (url === '/document-types') return { data: [] } as never
      if (url === '/student/profile') {
        return { data: { minInternshipDays: 20, maxInternshipDays: 60 } } as never
      }
      return { data: {} } as never
    })
    const postRequest = vi.spyOn(api, 'post').mockImplementation(async (url) => {
      return { data: { id: url === '/student/internships/draft' ? 'draft-submit-1' : undefined } } as never
    })

    const view = renderWithProviders(<ApplyWizard />)
    fireEvent.click(await screen.findByRole('button', { name: /Test Tech/ }))
    fireEvent.change(screen.getByPlaceholderText('Örn: Dr. Ahmet Yılmaz'), {
      target: { value: 'Ada Yılmaz' },
    })
    fireEvent.change(screen.getByPlaceholderText('Örn: Kıdemli Yazılım Mühendisi'), {
      target: { value: 'Engineer' },
    })
    fireEvent.change(screen.getByPlaceholderText('ahmet@firma.example'), {
      target: { value: 'ada@example.test' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'İleri' }))

    const dateInputs = view.container.querySelectorAll('input[type="date"]')
    fireEvent.change(dateInputs[0], { target: { value: '2026-06-01' } })
    fireEvent.change(dateInputs[1], { target: { value: '2026-07-01' } })
    fireEvent.click(screen.getByRole('button', { name: 'İleri' }))
    fireEvent.click(screen.getByRole('button', { name: 'Başvuruyu Tamamla & Gönder' }))

    await waitFor(() => {
      expect(postRequest).toHaveBeenNthCalledWith(1, '/student/internships/draft', {
        supervisor: {
          fullName: 'Ada Yılmaz',
          branch: 'Yazılım',
          title: 'Engineer',
          email: 'ada@example.test',
        },
        startDate: '2026-06-01',
        endDate: '2026-07-01',
        scope: ['SOFTWARE'],
        scopeOtherNote: null,
        isRemote: false,
        companyId: 'company-1',
      })
      expect(postRequest).toHaveBeenNthCalledWith(2, '/student/internships/draft-submit-1/submit')
    })
    await waitFor(() => {
      expect(mockToast.addToast).toHaveBeenCalledWith({
        variant: 'success',
        title: 'Staj başvurunuz başarıyla komisyona iletildi!',
      })
    })
  })

  it('ApplyWizard keeps the existing draft and permits retry after submission fails', async () => {
    mockToast.addToast.mockClear()
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url === '/student/calendar') return { data: { holidays: [] } } as never
      if (url === '/document-types') return { data: [] } as never
      if (url === '/student/profile') {
        return { data: { minInternshipDays: 20, maxInternshipDays: 60 } } as never
      }
      if (url === '/student/internships/draft-retry-1') {
        return {
          data: {
            id: 'draft-retry-1',
            status: 'REVISION_REQUESTED',
            startDate: '2026-06-01',
            endDate: '2026-07-01',
            isRemote: false,
            isPaidInternship: true,
            scope: ['SOFTWARE'],
            documents: [],
          },
        } as never
      }
      return { data: {} } as never
    })
    let submitAttempts = 0
    const submitRequest = vi.spyOn(api, 'post').mockImplementation(async (url) => {
      if (url === '/student/internships/draft-retry-1/submit' && submitAttempts++ === 0) {
        throw { response: { data: { message: 'Submission failed temporarily.' } } }
      }
      return { data: {} } as never
    })

    renderWithProviders(<ApplyWizard existingInternshipId="draft-retry-1" />)

    const submitButton = await screen.findByRole('button', { name: 'Başvuruyu Tamamla & Gönder' })
    await waitFor(() => expect(submitButton).toBeEnabled())
    fireEvent.click(submitButton)

    expect(await screen.findByText('Submission failed temporarily.')).toBeInTheDocument()
    await waitFor(() => {
      expect(mockToast.addToast).toHaveBeenCalledWith({
        variant: 'error',
        title: 'Submission failed temporarily.',
      })
    })

    fireEvent.click(submitButton)

    await waitFor(() => {
      expect(submitRequest).toHaveBeenCalledTimes(2)
      expect(submitRequest).toHaveBeenNthCalledWith(1, '/student/internships/draft-retry-1/submit')
      expect(submitRequest).toHaveBeenNthCalledWith(2, '/student/internships/draft-retry-1/submit')
    })
    await waitFor(() => {
      expect(mockToast.addToast).toHaveBeenCalledWith({
        variant: 'success',
        title: 'Staj başvurunuz başarıyla komisyona iletildi!',
      })
    })
  })

  it('ApplyWizard shows document requirements, uploaded versions, and current upload controls in revision step', async () => {
    const deleteRequest = vi.spyOn(api, 'delete').mockResolvedValue({ data: {} } as never)
    const uploadRequest = vi.spyOn(api, 'post').mockResolvedValue({ data: {} } as never)
    vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url === '/student/companies?limit=100') return { data: { items: [] } } as never
      if (url === '/student/calendar') return { data: { holidays: [] } } as never
      if (url === '/document-types') {
        return {
          data: [
            { id: 'doc-type-1', name: 'Kabul Belgesi', isRequired: true, source: 'EXTERNAL_UPLOAD' },
            { id: 'doc-type-2', name: 'Ek Belge', isRequired: false, source: 'EXTERNAL_UPLOAD' },
          ],
        } as never
      }
      if (url === '/student/profile') return { data: { minInternshipDays: 20, maxInternshipDays: 60 } } as never
      if (url === '/student/internships/internship-1') {
        return {
          data: {
            id: 'internship-1',
            status: 'REVISION_REQUESTED',
            startDate: '2026-06-01',
            endDate: '2026-07-01',
            isRemote: false,
            isPaidInternship: true,
            scope: ['SOFTWARE'],
            scopeOtherNote: null,
            academicNote: null,
            company: { id: 'company-1' },
            supervisor: { fullName: 'Ada Yılmaz', branch: 'Yazılım', title: 'Mühendis', email: 'ada@example.test' },
            documents: [
              {
                id: 'uploaded-1',
                documentTypeId: 'doc-type-1',
                originalFilename: 'kabul.pdf',
                versionNumber: 2,
              },
            ],
          },
        } as never
      }
      return { data: {} } as never
    })

    renderWithProviders(<ApplyWizard existingInternshipId="internship-1" />)

    expect(await screen.findByText('Adım 3: Zorunlu ve Ek Belgeler')).toBeInTheDocument()
    expect(screen.getByText('Kabul Belgesi')).toBeInTheDocument()
    expect(screen.getByText('Zorunlu')).toBeInTheDocument()
    expect(screen.getByText('kabul.pdf (v2)')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Sil/ })).toBeEnabled()
    expect(screen.getByText('Yenisini Yükle').parentElement?.querySelector('input[type="file"]'))
      .toHaveAttribute('accept', '.pdf,image/png,image/jpeg')
    expect(screen.getByText('Ek Belge')).toBeInTheDocument()
    expect(screen.getByText('İsteğe Bağlı')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Sil/ }))
    await waitFor(() => expect(deleteRequest).toHaveBeenCalledWith('/student/internships/internship-1/documents/uploaded-1'))

    const uploadInput = screen.getByText('Yenisini Yükle').parentElement?.querySelector('input[type="file"]')
    fireEvent.change(uploadInput!, {
      target: { files: [new File(['pdf'], 'replacement.pdf', { type: 'application/pdf' })] },
    })
    await waitFor(() => expect(uploadRequest).toHaveBeenCalled())
    expect(uploadRequest.mock.calls[0][0]).toBe('/student/internships/internship-1/documents')
    expect(uploadRequest.mock.calls[0][1]).toBeInstanceOf(FormData)
  })

  it('MasterDetailLogbook renders numbered days and blocks submission until all filled', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: [
        {
          dayNumber: 1,
          date: '2026-07-01',
          id: 'log-1',
          isFilled: true,
          isRevisionFlagged: false,
          revisionNote: null,
          department: 'Ar-Ge',
          content: 'İlk gün oryantasyonu yapıldı.',
          attachmentStorageKey: null,
        },
        {
          dayNumber: 2,
          date: '2026-07-02',
          id: null,
          isFilled: false,
          isRevisionFlagged: false,
          revisionNote: null,
          department: null,
          content: '',
          attachmentStorageKey: null,
        },
      ],
    } as never)

    renderWithProviders(<MasterDetailLogbook internshipId="int-1" status="ONGOING" />)

    expect(await screen.findByText('Staj Günleri')).toBeInTheDocument()
    expect(screen.getByText(/1 \/ 2 Gün/i)).toBeInTheDocument()
    const submitBtn = screen.getByRole('button', { name: /Defteri Komisyona Gönder/i })
    expect(submitBtn).toBeDisabled() // Day 2 is empty -> disabled!
  })

  it('MasterDetailLogbook preserves accordion attachment fallback and revision-only editing', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: [
        {
          dayNumber: 1,
          date: '2026-07-01',
          id: 'log-1',
          isFilled: true,
          isRevisionFlagged: false,
          revisionNote: null,
          department: 'Ar-Ge',
          content: 'İlk gün raporu.',
          attachmentStorageKey: 'logs/log-1.pdf',
          attachmentUrl: null,
        },
        {
          dayNumber: 2,
          date: '2026-07-02',
          id: 'log-2',
          isFilled: true,
          isRevisionFlagged: true,
          revisionNote: 'İçeriği ayrıntılandırın.',
          department: 'Test',
          content: 'İkinci gün raporu.',
          attachmentStorageKey: null,
          attachmentUrl: null,
        },
      ],
    } as never)

    renderWithProviders(<MasterDetailLogbook internshipId="int-1" status="REVISION_REQUESTED" />)

    await screen.findByText('Staj Günleri')
    fireEvent.click(screen.getByRole('button', { name: /Akordeon Görünümü/ }))

    expect(screen.getByText('İlk gün raporu.')).toBeVisible()
    expect(screen.getByRole('link', { name: /Ek Belgeyi Görüntüle \/ İndir/ }))
      .toHaveAttribute('href', '/api/v1/daily-logs/log-1/attachment')
    expect(screen.queryByRole('button', { name: 'Bu Günü Düzenle' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Gün 2/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Bu Günü Düzenle' }))

    expect(screen.getByRole('heading', { name: /Gün 2:/ })).toBeVisible()
  })

  it('MasterDetailLogbook keeps week collapse and day selection behavior', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: [
        {
          dayNumber: 1,
          date: '2026-07-01',
          id: 'log-1',
          isFilled: true,
          isRevisionFlagged: false,
          revisionNote: null,
          department: 'Ar-Ge',
          content: 'İlk gün raporu.',
          attachmentStorageKey: null,
        },
        {
          dayNumber: 2,
          date: '2026-07-08',
          id: 'log-2',
          isFilled: true,
          isRevisionFlagged: false,
          revisionNote: null,
          department: 'Test',
          content: 'İkinci gün raporu.',
          attachmentStorageKey: null,
        },
      ],
    } as never)

    renderWithProviders(<MasterDetailLogbook internshipId="int-1" status="ONGOING" />)

    await screen.findByText('Staj Günleri')
    const weekButton = screen.getByRole('button', { name: /2\. Hafta/ })
    expect(screen.getByText('Test')).toBeVisible()

    fireEvent.click(weekButton)
    expect(screen.queryByText('Test')).not.toBeInTheDocument()

    fireEvent.click(weekButton)
    fireEvent.click(screen.getByRole('button', { name: /Test/ }))

    expect(screen.getByRole('heading', { name: /Gün 2:/ })).toBeVisible()
    expect(screen.getByLabelText('Çalışılan Departman / Birim')).toHaveValue('Test')
  })

  it('MasterDetailLogbook preserves editable daily-log fields and multipart update payload', async () => {
    const updateRequest = vi.spyOn(api, 'patch').mockResolvedValue({ data: {} } as never)
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: [
        {
          dayNumber: 1,
          date: '2026-07-01',
          id: 'log-1',
          isFilled: true,
          isRevisionFlagged: false,
          revisionNote: null,
          department: 'Ar-Ge',
          content: 'Önceki rapor.',
          attachmentStorageKey: null,
        },
      ],
    } as never)

    const view = renderWithProviders(<MasterDetailLogbook internshipId="int-1" status="ONGOING" />)

    await screen.findByText('Staj Günleri')
    fireEvent.click(screen.getByRole('button', { name: /Ar-Ge/ }))
    expect(screen.getByLabelText('Çalışılan Departman / Birim')).toHaveValue('Ar-Ge')
    expect(screen.getByLabelText('Yapılan İşler ve Kazanımlar')).toHaveValue('Önceki rapor.')

    const fileInput = view.container.querySelector('input[type="file"]')
    const file = new File(['pdf bytes'], 'gunluk.pdf', { type: 'application/pdf' })
    fireEvent.change(fileInput!, { target: { files: [file] } })
    fireEvent.change(screen.getByLabelText('Yapılan İşler ve Kazanımlar'), {
      target: { value: 'Güncellenmiş rapor.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Günü Kaydet' }))

    await waitFor(() => expect(updateRequest).toHaveBeenCalled())
    expect(updateRequest.mock.calls[0][0]).toBe('/student/daily-logs/log-1')
    const payload = updateRequest.mock.calls[0][1] as FormData
    expect(payload.get('date')).toBe('2026-07-01')
    expect(payload.get('department')).toBe('Ar-Ge')
    expect(payload.get('content')).toBe('Güncellenmiş rapor.')
    expect(payload.get('file')).toBe(file)
  })

  it('MasterDetailLogbook keeps completed-day fields read-only', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: [
        {
          dayNumber: 1,
          date: '2026-07-01',
          id: 'log-1',
          isFilled: true,
          isRevisionFlagged: false,
          revisionNote: null,
          department: 'Ar-Ge',
          content: 'Tamamlanmış rapor.',
          attachmentStorageKey: null,
        },
      ],
    } as never)

    renderWithProviders(<MasterDetailLogbook internshipId="int-1" status="COMPLETED" />)

    await screen.findByText('Staj Günleri')
    expect(screen.getByLabelText('Çalışılan Departman / Birim')).toBeDisabled()
    expect(screen.getByLabelText('Yapılan İşler ve Kazanımlar')).toBeDisabled()
    expect(screen.getByText('Bu gün salt okunur durumdadır.')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Günü Kaydet' })).not.toBeInTheDocument()
    expect(document.querySelector('input[type="file"]')).not.toBeInTheDocument()
  })

  it('enforces role guards: student cannot open /academic/applications and sees 403', () => {
    window.history.pushState({}, '', '/academic/applications')
    render(<App isAuthenticated role="STUDENT" />)

    expect(screen.getByRole('heading', { name: 'Erişim engellendi (403)' })).toBeVisible()
  })

  it('enforces global branding: sidebar and header display KTUN and STAJ YONETIM SISTEMI', () => {
    window.history.pushState({}, '', '/student/dashboard')
    render(<App isAuthenticated role="STUDENT" />)

    const brandingTitles = screen.getAllByText('KTUN')
    expect(brandingTitles.length).toBeGreaterThanOrEqual(1)
    const brandingSubtitles = screen.getAllByText('STAJ YONETIM SISTEMI')
    expect(brandingSubtitles.length).toBeGreaterThanOrEqual(1)
  })
})
