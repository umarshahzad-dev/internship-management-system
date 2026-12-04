import { lazy, Suspense, type ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { LoadingState } from '../components/ui'
import { AuthenticatedLayout } from '../layout/AuthenticatedLayout'
import { PublicLayout } from '../layout/PublicLayout'
import { useAuth, type UserRole } from '../features/auth'
import { AuthGuard, RoleGuard } from './guards'
import { DocumentTitle, MaintenancePage, NotFoundPage } from './pages'
import { RouteErrorBoundary } from './RouteErrorBoundary'
import { canAccessRoute, type RoutePermissionKey } from './route-permissions'

const LoginPage = lazy(() => import('../features/auth/LoginPage').then((m) => ({ default: m.LoginPage })))
const ForgotPasswordPage = lazy(() => import('../features/auth/PasswordResetPages').then((m) => ({ default: m.ForgotPasswordPage })))
const ResetPasswordPage = lazy(() => import('../features/auth/PasswordResetPages').then((m) => ({ default: m.ResetPasswordPage })))
const ChangePasswordPage = lazy(() => import('../features/auth/ChangePasswordPage').then((m) => ({ default: m.ChangePasswordPage })))
const InternshipListPage = lazy(() => import('../features/internships/InternshipListPage').then((m) => ({ default: m.InternshipListPage })))
const InternshipDetailPage = lazy(() => import('../features/internships/InternshipDetailPage').then((m) => ({ default: m.InternshipDetailPage })))
const InternshipDocumentsPage = lazy(() => import('../features/internships/pages/InternshipDocumentsPage').then((m) => ({ default: m.InternshipDocumentsPage })))
const SgkPage = lazy(() => import('../features/sgk').then((m) => ({ default: m.SgkPage })))
const InternshipActionPage = lazy(() => import('../features/internships/pages/InternshipActionPage').then((m) => ({ default: m.InternshipActionPage })))
const PdfDownloadPage = lazy(() => import('../features/shared/pages/PdfDownloadPage').then((m) => ({ default: m.PdfDownloadPage })))
const AcademicScoringPage = lazy(() => import('../features/academic/pages/AcademicScoringPage').then((m) => ({ default: m.AcademicScoringPage })))
const ProfilePage = lazy(() => import('../features/profile/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })))
const StudentDashboardPage = lazy(() => import('../features/student/pages/StudentDashboardPage').then((m) => ({ default: m.StudentDashboardPage })))
const StudentInternshipsPage = lazy(() => import('../features/student/pages/StudentInternshipsPage').then((m) => ({ default: m.StudentInternshipsPage })))
const StudentInternshipDetailPage = lazy(() => import('../features/student/pages/StudentInternshipDetailPage').then((m) => ({ default: m.StudentInternshipDetailPage })))
const StudentApplyPage = lazy(() => import('../features/student/pages/StudentApplyPage').then((m) => ({ default: m.StudentApplyPage })))
const StudentCalendarPage = lazy(() => import('../features/student/pages/StudentCalendarPage').then((m) => ({ default: m.StudentCalendarPage })))
const StudentResourcesPage = lazy(() => import('../features/student/pages/StudentResourcesPage').then((m) => ({ default: m.StudentResourcesPage })))
const StudentCompaniesPage = lazy(() => import('../features/student/pages/StudentCompaniesPage').then((m) => ({ default: m.StudentCompaniesPage })))
const StudentProfilePage = lazy(() => import('../features/student/pages/StudentProfilePage').then((m) => ({ default: m.StudentProfilePage })))
const StudentOperationsPage = lazy(() => import('../features/student/pages/StudentOperationsPage').then((m) => ({ default: m.StudentOperationsPage })))
const AcademicDashboardPage = lazy(() => import('../features/academic/pages/AcademicDashboardPage').then((m) => ({ default: m.AcademicDashboardPage })))
const AcademicApplicationsPage = lazy(() => import('../features/academic/pages/AcademicApplicationsPage').then((m) => ({ default: m.AcademicApplicationsPage })))
const AcademicEvaluationsPage = lazy(() => import('../features/academic/pages/AcademicEvaluationsPage').then((m) => ({ default: m.AcademicEvaluationsPage })))
const AcademicDocumentTypesPage = lazy(() => import('../features/academic/pages/AcademicDocumentTypesPage').then((m) => ({ default: m.AcademicDocumentTypesPage })))
const AcademicResourcesPage = lazy(() => import('../features/academic/pages/AcademicResourcesPage').then((m) => ({ default: m.AcademicResourcesPage })))
const AcademicStudentsPage = lazy(() => import('../features/academic/pages/AcademicStudentsPage').then((m) => ({ default: m.AcademicStudentsPage })))
const StudentFilePage = lazy(() => import('../features/shared/pages/StudentFilePage').then((m) => ({ default: m.StudentFilePage })))
const AcademicAnnouncementsPage = lazy(() => import('../features/academic/pages/AcademicAnnouncementsPage').then((m) => ({ default: m.AcademicAnnouncementsPage })))
const AcademicCompaniesPage = lazy(() => import('../features/academic/pages/AcademicCompaniesPage').then((m) => ({ default: m.AcademicCompaniesPage })))
const AcademicProfilePage = lazy(() => import('../features/academic/pages/AcademicProfilePage').then((m) => ({ default: m.AcademicProfilePage })))
const AcademicArchivePage = lazy(() => import('../features/academic/pages/AcademicArchivePage').then((m) => ({ default: m.AcademicArchivePage })))
const AdministrativeDashboardPage = lazy(() => import('../features/administrative/pages/AdministrativeDashboardPage').then((m) => ({ default: m.AdministrativeDashboardPage })))
const AdministrativeSgkQueuePage = lazy(() => import('../features/administrative/pages/AdministrativeSgkQueuePage').then((m) => ({ default: m.AdministrativeSgkQueuePage })))
const AdministrativeInternshipsPage = lazy(() => import('../features/administrative/pages/AdministrativeInternshipsPage').then((m) => ({ default: m.AdministrativeInternshipsPage })))
const AdministrativeCompaniesPage = lazy(() => import('../features/administrative/pages/AdministrativeCompaniesPage').then((m) => ({ default: m.AdministrativeCompaniesPage })))
const AdministrativeAnnouncementsPage = lazy(() => import('../features/administrative/pages/AdministrativeAnnouncementsPage').then((m) => ({ default: m.AdministrativeAnnouncementsPage })))
const AdminDashboardPage = lazy(() => import('../features/admin/pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })))
const AdminInternshipDetailPage = lazy(() => import('../features/admin/pages/AdminInternshipDetailPage').then((m) => ({ default: m.AdminInternshipDetailPage })))
const AdminInternshipsPage = lazy(() => import('../features/admin/pages/AdminInternshipsPage').then((m) => ({ default: m.AdminInternshipsPage })))
const AdminOperationsPage = lazy(() => import('../features/admin/pages/AdminOperationsPage').then((m) => ({ default: m.AdminOperationsPage })))
const AdminCrudPage = lazy(() => import('../features/admin/pages/AdminCrudPages').then((m) => ({ default: m.AdminCrudPage })))
const EmployerApprovalPage = lazy(() => import('../features/public/pages/EmployerApprovalPage').then((m) => ({ default: m.EmployerApprovalPage })))
const EmployerEvaluationPage = lazy(() => import('../features/public/pages/EmployerEvaluationPage').then((m) => ({ default: m.EmployerEvaluationPage })))
const PublicVerificationPage = lazy(() => import('../features/public/pages/PublicVerificationPage').then((m) => ({ default: m.PublicVerificationPage })))
const PublicZorunluStajVerificationPage = lazy(() => import('../features/public/pages/PublicZorunluStajVerificationPage').then((m) => ({ default: m.PublicZorunluStajVerificationPage })))
const SystemConfigsPage = lazy(() => import('../features/admin/pages/SystemConfigsPage').then((m) => ({ default: m.SystemConfigsPage })))
const ReadOnlyCatalogPage = lazy(() => import('../features/catalogs/pages/ReadOnlyCatalogPage').then((m) => ({ default: m.ReadOnlyCatalogPage })))
const AdminAnnouncementsPage = lazy(() => import('../features/announcement/pages/AdminAnnouncementsPage').then((m) => ({ default: m.AdminAnnouncementsPage })))
const CalendarHolidaysPage = lazy(() => import('../features/admin/pages/CalendarHolidaysPage').then((m) => ({ default: m.CalendarHolidaysPage })))
const AdminReportsPage = lazy(() => import('../features/admin/pages/AdminReportsPage').then((m) => ({ default: m.AdminReportsPage })))

export interface AppRoutesProps { isAuthenticated?: boolean; role?: UserRole }
function permitted(role: UserRole, permission: RoutePermissionKey, page: ReactNode) { return <RoleGuard role={role} allowedRoles={permissionRoles(permission)}>{page}</RoleGuard> }
function permissionRoles(permission: RoutePermissionKey) {
  const roles: UserRole[] = ['STUDENT', 'ACADEMIC', 'ADMINISTRATIVE', 'ADMIN']
  return roles.filter((role) => canAccessRoute(permission, role))
}
function dashboardForRole(role: UserRole) {
  if (role === 'ADMIN') return <AdminDashboardPage />
  if (role === 'ACADEMIC') return <AcademicDashboardPage />
  if (role === 'ADMINISTRATIVE') return <AdministrativeDashboardPage />
  return <StudentDashboardPage />
}
export function AppRoutes({ isAuthenticated, role }: AppRoutesProps) {
  const auth = useAuth()
  const location = useLocation()
  const effectiveIsAuthenticated = isAuthenticated ?? auth.isAuthenticated
  const effectiveRole = role ?? auth.user?.role ?? 'STUDENT'
  const effectiveLoading = isAuthenticated === undefined ? auth.isLoading : false
  return <RouteErrorBoundary key={location.pathname}><Suspense fallback={<LoadingState />}><Routes>
    <Route path="/" element={<Navigate to="/login" replace />} />
    <Route path="/login" element={auth.isAuthenticated ? <Navigate to="/dashboard" replace /> : <PublicLayout><DocumentTitle title="Oturum aç" /><LoginPage onAuthenticated={auth.setSessionUser} /></PublicLayout>} />
    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
    <Route path="/reset-password" element={<ResetPasswordPage />} />
    <Route path="/maintenance" element={<MaintenancePage />} />
    <Route path="/employer/approve/:token" element={<PublicLayout><EmployerApprovalPage /></PublicLayout>} />
    <Route path="/employer/evaluate/:token" element={<PublicLayout><EmployerEvaluationPage /></PublicLayout>} />
    <Route path="/verify/zorunlu-staj/:studentId" element={<PublicLayout><PublicZorunluStajVerificationPage /></PublicLayout>} />
    <Route path="/verify/:internshipId" element={<PublicLayout><PublicVerificationPage /></PublicLayout>} />
    <Route element={<AuthGuard isAuthenticated={effectiveIsAuthenticated} isLoading={effectiveLoading} />}>
      <Route path="/change-password" element={<ChangePasswordPage />} />
      <Route element={<AuthenticatedLayout role={effectiveRole} />}>
        <Route
          path="/dashboard"
          element={
          effectiveRole === 'ADMINISTRATIVE' ? (
            <Navigate to="/admin-staff/dashboard" replace />
          ) : effectiveRole === 'ACADEMIC' ? (
            <Navigate to="/academic/dashboard" replace />
          ) : effectiveRole === 'STUDENT' ? (
            <Navigate to="/student/dashboard" replace />
          ) : (
            permitted(effectiveRole, 'dashboard', dashboardForRole(effectiveRole))
          )
        }
      />
      {/* Student Portal Routes */}
      <Route path="/student/dashboard" element={permitted(effectiveRole, 'studentDashboard', <StudentDashboardPage />)} />
      <Route path="/student/internships" element={permitted(effectiveRole, 'studentInternships', <StudentInternshipsPage />)} />
      <Route path="/student/internships/:id" element={permitted(effectiveRole, 'studentInternships', <StudentInternshipDetailPage />)} />
      <Route path="/student/apply" element={permitted(effectiveRole, 'studentApply', <StudentApplyPage />)} />
      <Route path="/student/calendar" element={permitted(effectiveRole, 'studentCalendar', <StudentCalendarPage />)} />
      <Route path="/student/resources" element={permitted(effectiveRole, 'studentResources', <StudentResourcesPage />)} />
      <Route path="/student/companies" element={permitted(effectiveRole, 'studentCompanies', <StudentCompaniesPage />)} />
      <Route path="/student/profile" element={permitted(effectiveRole, 'studentProfile', <StudentProfilePage />)} />
      <Route path="/academic/dashboard" element={permitted(effectiveRole, 'academicDashboard', <AcademicDashboardPage />)} />
      <Route path="/academic/applications" element={permitted(effectiveRole, 'academicApplications', <AcademicApplicationsPage />)} />
      <Route path="/academic/evaluations" element={permitted(effectiveRole, 'academicEvaluations', <AcademicEvaluationsPage />)} />
      <Route path="/academic/students" element={permitted(effectiveRole, 'academicStudents', <AcademicStudentsPage />)} />
      <Route path="/academic/students/:id/file" element={permitted(effectiveRole, 'academicStudentFile', <StudentFilePage audience="academic" />)} />
      <Route path="/academic/document-types" element={permitted(effectiveRole, 'academicDocumentTypes', <AcademicDocumentTypesPage />)} />
      <Route path="/academic/resources" element={permitted(effectiveRole, 'academicResources', <AcademicResourcesPage />)} />
      <Route path="/academic/announcements" element={permitted(effectiveRole, 'academicAnnouncements', <AcademicAnnouncementsPage />)} />
      <Route path="/academic/companies" element={permitted(effectiveRole, 'academicCompanies', <AcademicCompaniesPage />)} />
      <Route path="/academic/archive" element={permitted(effectiveRole, 'academicArchive', <AcademicArchivePage />)} />
      <Route path="/academic/profile" element={permitted(effectiveRole, 'academicProfile', <AcademicProfilePage />)} />
      <Route path="/admin-staff/dashboard" element={permitted(effectiveRole, 'adminStaffDashboard', <AdministrativeDashboardPage />)} />
      <Route path="/admin-staff/sgk-queue" element={permitted(effectiveRole, 'adminStaffSgkQueue', <AdministrativeSgkQueuePage />)} />
      <Route path="/admin-staff/internships" element={permitted(effectiveRole, 'adminStaffInternships', <AdministrativeInternshipsPage />)} />
      <Route path="/admin-staff/students/:id/file" element={permitted(effectiveRole, 'adminStaffStudentFile', <StudentFilePage audience="admin-staff" />)} />
      <Route path="/admin-staff/companies" element={permitted(effectiveRole, 'adminStaffCompanies', <AdministrativeCompaniesPage />)} />
      <Route path="/admin-staff/announcements" element={permitted(effectiveRole, 'adminStaffAnnouncements', <AdministrativeAnnouncementsPage />)} />
      <Route path="/admin/dashboard" element={permitted(effectiveRole, 'adminDashboard', <AdminDashboardPage />)} />
      <Route path="/admin/internships" element={permitted(effectiveRole, 'adminInternships', <AdminInternshipsPage />)} />
      <Route path="/admin/internships/:id" element={permitted(effectiveRole, 'adminInternships', <AdminInternshipDetailPage />)} />
      <Route path="/admin/reports" element={permitted(effectiveRole, 'adminReports', <AdminReportsPage />)} />
      <Route path="/internships" element={permitted(effectiveRole, 'internships', <InternshipListPage role={effectiveRole} />)} />
      <Route path="/internships/documents/zorunlu-staj-belgesi" element={permitted(effectiveRole, 'mandatoryLetter', <PdfDownloadPage role={effectiveRole} title="Zorunlu staj belgesi" endpoint="/internships/documents/zorunlu-staj-belgesi" filename="zorunlu-staj-belgesi.pdf" />)} />
      <Route path="/internships/:id/application-form" element={permitted(effectiveRole, 'applicationForm', <PdfDownloadPage title="Staj başvuru formu" endpoint="/internships/:id/application-form" filename="basvuru-formu.pdf" />)} />
      <Route path="/internships/:id" element={permitted(effectiveRole, 'internshipDetail', <InternshipDetailPage role={effectiveRole} />)} />
      <Route path="/internships/:id/documents" element={permitted(effectiveRole, 'internshipDocuments', <InternshipDocumentsPage role={effectiveRole} />)} />
      <Route
        path="/profile"
        element={
          effectiveRole === 'ACADEMIC' ? (
            <Navigate to="/academic/profile" replace />
          ) : effectiveRole === 'STUDENT' ? (
            <Navigate to="/student/profile" replace />
          ) : (
            permitted(effectiveRole, 'profile', <ProfilePage />)
          )
        }
      />
      <Route path="/staj-islemleri" element={permitted(effectiveRole, 'studentOperations', <StudentOperationsPage />)} />
      <Route path="/companies" element={permitted(effectiveRole, 'companies', effectiveRole === 'ADMIN' ? <AdminCrudPage domain="companies" /> : <ReadOnlyCatalogPage domain="companies" />)} />
      <Route path="/admin/companies" element={permitted(effectiveRole, 'companies', <AdminCrudPage domain="companies" />)} />
      <Route path="/document-types" element={permitted(effectiveRole, 'documentTypes', <ReadOnlyCatalogPage domain="document-types" />)} />
      <Route path="/calendars" element={<Navigate to="/calendar" replace />} />
      <Route path="/calendars/*" element={<Navigate to="/calendar" replace />} />
      <Route path="/holidays" element={<Navigate to="/calendar" replace />} />
      <Route path="/holidays/*" element={<Navigate to="/calendar" replace />} />
      <Route path="/calendar" element={permitted(effectiveRole, 'calendar', effectiveRole === 'ADMIN' ? <CalendarHolidaysPage /> : <ReadOnlyCatalogPage domain="calendars" />)} />
      <Route path="/sgk" element={permitted(effectiveRole, 'sgk', <SgkPage />)} />
      <Route path="/internships/:id/sgk" element={permitted(effectiveRole, 'internshipSgk', <SgkPage />)} />
      <Route path="/sgk/:id/upload" element={permitted(effectiveRole, 'sgkUpload', <SgkPage />)} />
      <Route path="/sgk/:id/status" element={permitted(effectiveRole, 'sgkStatus', <SgkPage />)} />
      <Route path="/internships/:id/approve" element={permitted(effectiveRole, 'approve', <InternshipActionPage action="approve" title="Stajı onayla" />)} />
      <Route path="/internships/:id/reject" element={permitted(effectiveRole, 'reject', <InternshipActionPage action="reject" title="Stajı reddet" />)} />
      <Route path="/internships/:id/request-revision" element={permitted(effectiveRole, 'requestRevision', <InternshipActionPage action="request-revision" title="Revizyon iste" />)} />
      <Route path="/internships/:id/sicil-fisi" element={permitted(effectiveRole, 'sicilFisi', <PdfDownloadPage title="Sicil fişi" endpoint="/internships/:id/sicil-fisi" filename="sicil-fisi.pdf" />)} />
      <Route path="/internships/:id/transition-to-ongoing" element={permitted(effectiveRole, 'transitionToOngoing', <InternshipActionPage action="transition-to-ongoing" title="Stajı başlat" />)} />
      <Route path="/internships/:id/finalize" element={permitted(effectiveRole, 'finalize', <InternshipActionPage action="finalize" title="Stajı kesinleştir" />)} />
      <Route path="/scoring/:internshipId" element={permitted(effectiveRole, 'scoring', <AcademicScoringPage />)} />
      <Route path="/users" element={permitted(effectiveRole, 'users', <AdminOperationsPage mode="users" />)} />
      <Route path="/admin/users" element={permitted(effectiveRole, 'users', <AdminOperationsPage mode="users" />)} />
      <Route path="/departments" element={permitted(effectiveRole, 'departments', <AdminOperationsPage mode="departments" />)} />
      <Route path="/system-configs" element={permitted(effectiveRole, 'systemConfigs', <SystemConfigsPage role={effectiveRole} />)} />
      <Route path="/announcements" element={permitted(effectiveRole, 'announcements', <AdminAnnouncementsPage />)} />
      <Route path="*" element={<NotFoundPage />} />
    </Route></Route>
    <Route path="*" element={<NotFoundPage />} />
  </Routes></Suspense></RouteErrorBoundary>
}
