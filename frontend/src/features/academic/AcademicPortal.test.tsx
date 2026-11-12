import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi, afterEach } from 'vitest'
import { api } from '../../lib/api'
import { AcademicDashboardPage } from './pages/AcademicDashboardPage'
import { AcademicApplicationsPage } from './pages/AcademicApplicationsPage'
import { AcademicEvaluationsPage } from './pages/AcademicEvaluationsPage'
import { AcademicDocumentTypesPage } from './pages/AcademicDocumentTypesPage'
import { AcademicResourcesPage } from './pages/AcademicResourcesPage'
import { AcademicStudentsPage } from './pages/AcademicStudentsPage'
import { AcademicCompaniesPage } from './pages/AcademicCompaniesPage'
import { AcademicAnnouncementsPage } from './pages/AcademicAnnouncementsPage'
import { ToastContext } from '../../components/ui/toast-context'
import { AuthProvider } from '../auth/auth-context'
import type { UserProfile } from '../auth/auth.types'

const mockToast = {
  addToast: vi.fn(),
  dismissToast: vi.fn(),
}

const mockAcademicUser: UserProfile = {
  id: 'user-academic-1',
  email: 'komisyon@ktun.edu.tr',
  firstName: 'Ahmet',
  lastName: 'Hoca',
  role: 'ACADEMIC',
  departmentId: 'dept-soft-eng',
  profilePhotoPath: null,
}

function renderWithProviders(ui: React.ReactElement, initialRoute = '/') {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider initialUser={mockAcademicUser} restoreSession={false}>
        <ToastContext.Provider value={mockToast}>
          <MemoryRouter initialEntries={[initialRoute]}>
            {ui}
          </MemoryRouter>
        </ToastContext.Provider>
      </AuthProvider>
    </QueryClientProvider>
  )
}

describe('Academic Portal Frontend Features', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders AcademicDashboardPage with 4 KPI cards and quick actions', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: {
        pendingApplications: 5,
        pendingEvaluations: 3,
        revisionRequested: 2,
        activeInternships: 12,
        commissionApprovalRate: 85,
        urgentApplications: [
          {
            id: 'app-1',
            studentName: 'Ahmet Yılmaz',
            studentNumber: '2026001',
            companyName: 'Aselsan',
            submittedAt: '2026-09-10T10:00:00Z',
          },
        ],
        recentEvaluations: [
          {
            id: 'eval-1',
            studentName: 'Fatma Kaya',
            studentNumber: '2026002',
            companyName: 'Havelsan',
            finalizedAt: '2026-09-09T14:00:00Z',
            result: 'PASS',
          },
        ],
      },
    })

    renderWithProviders(<AcademicDashboardPage />)

    expect(screen.getByRole('heading', { name: 'Staj Komisyonu Çalışma Alanı' })).toBeVisible()

    await waitFor(() => {
      expect(screen.getByText('Onay Bekleyen Başvurular')).toBeVisible()
      expect(screen.getByText('5')).toBeVisible()
      expect(screen.getByText('Defter Değerlendirme')).toBeVisible()
      expect(screen.getByText('3')).toBeVisible()
      expect(screen.getByText('Düzeltme İstenenler')).toBeVisible()
      expect(screen.getByText('2')).toBeVisible()
      expect(screen.getByText('Aktif Stajlar')).toBeVisible()
      expect(screen.getByText('12')).toBeVisible()
    })

    expect(screen.getByText('Komisyon Hızlı İşlemleri')).toBeVisible()
    expect(screen.getByText('Başvuruları İncele')).toBeVisible()
    expect(screen.getByText('Staj Defteri Değerlendir')).toBeVisible()
    expect(screen.getByText('Bölüm Belge Türleri')).toBeVisible()
    expect(screen.getByText('Yardımcı Dokümanlar')).toBeVisible()
  })

  it('renders AcademicApplicationsPage with search toolbar and tabs', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: {
        items: [
          {
            id: 'app-1',
            studentNumber: '2026001',
            studentName: 'Ahmet Yılmaz',
            companyName: 'Aselsan',
            startDate: '2026-07-01',
            endDate: '2026-07-30',
            submittedAt: '2026-06-15T10:00:00Z',
            status: 'PENDING_COMMISSION',
          },
        ],
        total: 1,
        page: 1,
        limit: 15,
      },
    })

    renderWithProviders(<AcademicApplicationsPage />)

    expect(screen.getByRole('heading', { name: 'Staj Başvuru Onayları' })).toBeVisible()
    expect(screen.getByText('Onay Bekleyenler')).toBeVisible()
    expect(screen.getByText('Düzeltme İstenenler')).toBeVisible()
    expect(screen.getByText('Tüm Başvurular')).toBeVisible()

    await waitFor(() => {
      expect(screen.getByText('Ahmet Yılmaz')).toBeVisible()
      expect(screen.getByText('Aselsan')).toBeVisible()
      expect(screen.getByText('İncele')).toBeVisible()
    })
  })

  it('AcademicApplicationsPage preserves the selected application detail content', async () => {
    vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/academic/applications') {
        return {
          data: {
            items: [{
              id: 'app-detail-1',
              studentNumber: '2026007',
              studentName: 'Zeynep Kaya',
              companyName: 'Örnek Teknoloji',
              startDate: '2026-07-01',
              endDate: '2026-07-30',
              submittedAt: '2026-06-15T10:00:00Z',
              status: 'PENDING_COMMISSION',
            }],
            total: 1,
            page: 1,
            limit: 15,
          },
        } as any
      }
      if (url === '/academic/applications/app-detail-1') {
        return {
          data: {
            id: 'app-detail-1',
            status: 'PENDING_COMMISSION',
            startDate: '2026-07-01',
            endDate: '2026-07-30',
            createdAt: '2026-06-15T10:00:00Z',
            updatedAt: '2026-06-15T10:00:00Z',
            student: {
              id: 'student-1',
              name: 'Zeynep Kaya',
              studentNumber: '2026007',
              email: 'zeynep@example.test',
            },
            company: {
              id: 'company-1',
              name: 'Örnek Teknoloji',
              taxNumber: '1234567890',
              sgkNumber: null,
              city: 'Konya',
              contactEmail: null,
            },
            documents: [{
              id: 'document-1',
              documentTypeId: 'type-1',
              documentTypeName: 'Kabul Formu',
              originalFilename: 'kabul-formu.pdf',
              status: 'APPROVED',
              versionNumber: 2,
              rejectionReason: null,
              downloadUrl: '/api/v1/documents/document-1/download',
            }],
            statusHistory: [],
          },
        } as any
      }
      return { data: {} } as any
    })

    renderWithProviders(<AcademicApplicationsPage />)
    fireEvent.click(await screen.findByRole('button', { name: /İncele/ }))

    expect(await screen.findByText('zeynep@example.test')).toBeVisible()
    expect(screen.getAllByText('Örnek Teknoloji').length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText('1234567890')).toBeVisible()
    expect(screen.getByText('Staj Dönemi ve Durumu')).toBeVisible()
    expect(screen.getAllByText('Komisyon Onayı Bekliyor').length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText('Kabul Formu')).toBeVisible()
    expect(screen.getByText('kabul-formu.pdf (v2)')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Onayla' })).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: 'Düzeltme İste' }))
    expect(screen.getByText('Düzeltme Talep Et')).toBeVisible()
    expect(screen.getByText(/en az 10 karakter/)).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: 'Düzeltme Gönder' }))
    expect(screen.getByText('Lütfen en az 10 karakterlik açıklayıcı bir gerekçe giriniz.')).toBeVisible()

    fireEvent.change(screen.getByLabelText('Gerekçe Açıklaması *'), {
      target: { value: 'Eksik belge bilgisi' },
    })
    expect(screen.queryByText('Lütfen en az 10 karakterlik açıklayıcı bir gerekçe giriniz.')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Vazgeç' }))
    expect(screen.queryByText('Düzeltme Talep Et')).not.toBeInTheDocument()
  })

  it('AcademicEvaluationsPage preserves document actions and the completion-only Sicil Fişi gate', async () => {
    vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url === '/academic/evaluations') {
        return {
          data: {
            items: [{
              internshipId: 'internship-evaluation-1',
              studentName: 'Deniz Arslan',
              studentNumber: '2026010',
              companyName: 'Örnek Savunma',
              endDate: '2026-08-30',
              employerEvaluationStatus: 'PENDING',
              submittedAt: null,
            }],
            total: 1,
            page: 1,
            limit: 15,
          },
        } as any
      }
      if (url === '/academic/evaluations/internship-evaluation-1') {
        return {
          data: {
            internship: {
              id: 'internship-evaluation-1',
              startDate: '2026-07-01',
              endDate: '2026-08-30',
              totalDays: 40,
              status: 'PENDING_EVALUATION',
            },
            student: { name: 'Deniz Arslan', number: '2026010', department: 'Bilgisayar Mühendisliği' },
            company: { name: 'Örnek Savunma', supervisorName: 'Ece Demir' },
            logs: [],
            evaluation: null,
            documents: { basvuruFormuUrl: '', stajDefteriUrl: '', sicilFisiUrl: null },
          },
        } as any
      }
      return { data: {} } as any
    })

    renderWithProviders(<AcademicEvaluationsPage />)
    expect(await screen.findByText('Deniz Arslan')).toBeVisible()
    expect(screen.getByText('2026010')).toBeVisible()
    expect(screen.getByText('Örnek Savunma')).toBeVisible()
    expect(screen.getByText('2026-08-30')).toBeVisible()
    fireEvent.click(await screen.findByRole('button', { name: 'Değerlendir' }))

    expect(await screen.findByText(/Staj Defteri ve Notlandırma: Deniz Arslan/)).toBeVisible()
    expect(screen.getByText(/Örnek Savunma · 2026-07-01/)).toBeVisible()
    expect(screen.getByRole('button', { name: 'Listeye Dön' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Staj Defteri PDF' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Sicil Fişi PDF' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Düzeltme İste' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Kaldı (Başarısız)' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Geçti (Başarılı)' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Listeye Dön' }))
    expect(await screen.findByText('Deniz Arslan')).toBeVisible()
  })

  it('renders AcademicDocumentTypesPage without department selector', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: [
        {
          id: 'dt-1',
          departmentId: 'dept-1',
          name: 'Staj Kabul Formu',
          description: 'İşyeri onaylı form',
          isRequired: true,
          source: 'EXTERNAL_UPLOAD',
          allowedFileTypes: ['pdf'],
          maxFileSize: 5,
          displayOrder: 1,
          createdAt: '2026-01-01',
        },
      ],
    })

    renderWithProviders(<AcademicDocumentTypesPage />)

    expect(screen.getByRole('heading', { name: 'Bölüm Staj Belge Türleri' })).toBeVisible()
    expect(screen.getByText('Yeni Belge Türü Ekle')).toBeVisible()

    // Department selector must NOT exist in Academic portal
    expect(screen.queryByLabelText(/Bölüm Seç/i)).not.toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByText('Staj Kabul Formu')).toBeVisible()
      expect(screen.getByText('Zorunlu Belge')).toBeVisible()
    })
  })

  it('renders AcademicResourcesPage with resource drive cards', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: [
        {
          id: 'res-1',
          departmentId: 'dept-1',
          title: '2026 Yaz Staj Kılavuzu',
          description: 'Öğrenciler için hazırlanmış staj yönergesi',
          filePath: 'resources/kilavuz.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 1048576,
          uploadedBy: 'Komisyon Başkanı',
          createdAt: '2026-05-01',
          updatedAt: '2026-05-01',
        },
      ],
    })

    renderWithProviders(<AcademicResourcesPage />)

    expect(screen.getByRole('heading', { name: 'Yardımcı Dokümanlar ve Dosya Sürücüsü' })).toBeVisible()
    expect(screen.getByText('Yeni Dosya Yükle')).toBeVisible()

    await waitFor(() => {
      expect(screen.getByText('2026 Yaz Staj Kılavuzu')).toBeVisible()
      expect(screen.getByText('1 MB')).toBeVisible()
      expect(screen.getByText('İndir')).toBeVisible()
    })
  })

  it('renders AcademicStudentsPage and filters correctly', async () => {
    vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
      if (url.includes('/academic/students')) {
        return {
          data: {
            items: [
              {
                id: 'stu-1',
                studentNumber: '2026001',
                fullName: 'Ahmet Yılmaz',
                classYear: '3. Sınıf',
                currentInternshipStatus: 'ONGOING',
                lastInternshipAt: '2026-07-01',
              },
            ],
            total: 1,
            page: 1,
            limit: 15,
          },
        } as any
      }
      return { data: {} } as any
    })

    renderWithProviders(<AcademicStudentsPage />)

    expect(screen.getByRole('heading', { name: 'Bölüm Öğrencileri ve Staj Durumları' })).toBeVisible()

    expect(await screen.findByText('Ahmet Yılmaz')).toBeInTheDocument()
    expect(screen.getByText('2026001')).toBeInTheDocument()
    expect(screen.getAllByText('Staj Devam Ediyor').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('Staj Geçmişi')).toBeInTheDocument()
  })

  it('renders AcademicCompaniesPage as read-only view', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: {
        items: [
          {
            id: 'comp-1',
            name: 'Roketsan A.Ş.',
            taxNumber: '1234567890',
            sgkNumber: '9876543210',
            city: 'Ankara',
          },
        ],
        total: 1,
        page: 1,
        limit: 15,
      },
    })

    renderWithProviders(<AcademicCompaniesPage />)

    expect(screen.getByRole('heading', { name: 'Staj Yapılan Firmalar' })).toBeVisible()

    // Read only: no create or edit buttons
    expect(screen.queryByRole('button', { name: /Yeni Firma Ekle/i })).not.toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByText('Roketsan A.Ş.')).toBeVisible()
      expect(screen.getByText('1234567890')).toBeVisible()
      expect(screen.getByText('Ankara')).toBeVisible()
    })
  })

  it('renders AcademicAnnouncementsPage for department announcements', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      data: [
        {
          id: 'ann-1',
          title: 'Staj Defteri Teslim Tarihleri',
          content: 'Defterlerin en geç 15 Eylül tarihine kadar sisteme yüklenmesi gerekmektedir.',
          isActive: true,
          createdAt: '2026-08-01',
        },
      ],
    })

    renderWithProviders(<AcademicAnnouncementsPage />)

    expect(screen.getByRole('heading', { name: 'Bölüm Staj Duyuruları' })).toBeVisible()
    expect(screen.getByText('Yeni Duyuru Ekle')).toBeVisible()

    await waitFor(() => {
      expect(screen.getByText('Staj Defteri Teslim Tarihleri')).toBeVisible()
      expect(screen.getAllByText('Yayında').length).toBeGreaterThan(0)
    })
  })
})
