import type { UserRole } from '../features/auth'

export const ROUTE_PERMISSIONS = {
  dashboard: ['STUDENT', 'ADMIN'],
  academicDashboard: ['ACADEMIC'],
  academicApplications: ['ACADEMIC'],
  academicEvaluations: ['ACADEMIC'],
  academicDocumentTypes: ['ACADEMIC'],
  academicResources: ['ACADEMIC'],
  academicStudents: ['ACADEMIC'],
  academicStudentFile: ['ACADEMIC', 'ADMIN'],
  academicAnnouncements: ['ACADEMIC'],
  academicCompanies: ['ACADEMIC'],
  academicProfile: ['ACADEMIC'],
  academicArchive: ['ACADEMIC'],
  adminDashboard: ['ADMIN'],
  adminStaffDashboard: ['ADMINISTRATIVE'],
  adminStaffSgkQueue: ['ADMINISTRATIVE'],
  adminStaffInternships: ['ADMINISTRATIVE'],
  adminStaffStudentFile: ['ADMINISTRATIVE', 'ADMIN'],
  adminStaffCompanies: ['ADMINISTRATIVE'],
  adminStaffAnnouncements: ['ADMINISTRATIVE'],
  internships: ['STUDENT'],
  internshipDetail: ['STUDENT', 'ACADEMIC'],
  internshipDocuments: ['STUDENT', 'ACADEMIC'],
  stajDefteri: ['STUDENT'],
  mandatoryLetter: ['STUDENT', 'ACADEMIC', 'ADMIN'],
  applicationForm: ['STUDENT', 'ACADEMIC', 'ADMINISTRATIVE'],
  profile: ['STUDENT', 'ACADEMIC', 'ADMINISTRATIVE', 'ADMIN'],
  profileNav: ['ADMINISTRATIVE', 'ADMIN'],
  studentOperations: ['STUDENT'],
  companies: ['ADMIN', 'STUDENT'],
  documentTypes: ['ADMIN'],
  studentDocumentTypes: ['STUDENT'],
  calendar: ['STUDENT', 'ACADEMIC', 'ADMIN'],
  sgk: ['ADMINISTRATIVE'],
  internshipSgk: ['ADMINISTRATIVE'],
  sgkUpload: ['ADMINISTRATIVE'],
  sgkStatus: ['ADMINISTRATIVE'],
  approve: ['ACADEMIC'],
  reject: ['ACADEMIC'],
  requestRevision: ['ACADEMIC'],
  sicilFisi: ['ACADEMIC'],
  transitionToOngoing: ['ADMINISTRATIVE'],
  finalize: ['ACADEMIC'],
  scoring: ['ACADEMIC'],
  users: ['ADMIN'],
  departments: ['ADMIN'],
  adminInternships: ['ADMIN'],
  systemConfigs: ['ADMIN'],
  adminReports: ['ADMIN'],
  announcements: ['ADMIN'],
  studentDashboard: ['STUDENT'],
  studentInternships: ['STUDENT'],
  studentApply: ['STUDENT'],
  studentCalendar: ['STUDENT'],
  studentResources: ['STUDENT'],
  studentCompanies: ['STUDENT'],
  studentProfile: ['STUDENT'],
} as const satisfies Record<string, readonly UserRole[]>

export type RoutePermissionKey = keyof typeof ROUTE_PERMISSIONS

export function canAccessRoute(permission: RoutePermissionKey, role: UserRole) {
  return (ROUTE_PERMISSIONS[permission] as readonly UserRole[]).includes(role)
}

export type NavigationIcon = 'dashboard' | 'internships' | 'calendar' | 'users' | 'departments' | 'companies' | 'documents' | 'shield' | 'settings' | 'announcement'

export interface NavigationDefinition {
  href: string
  permission: RoutePermissionKey
  label: string
  studentLabel?: string
  icon: NavigationIcon
}

export const STUDENT_NAVIGATION_ITEMS: NavigationDefinition[] = [
  { href: '/student/dashboard', permission: 'studentDashboard', label: 'Dashboard', icon: 'dashboard' },
  { href: '/student/internships', permission: 'studentInternships', label: 'Stajlarım', icon: 'internships' },
  { href: '/student/apply', permission: 'studentApply', label: 'Yeni Başvuru', icon: 'documents' },
  { href: '/student/calendar', permission: 'studentCalendar', label: 'Akademik Takvim', icon: 'calendar' },
  { href: '/student/resources', permission: 'studentResources', label: 'Kılavuzlar', icon: 'documents' },
  { href: '/student/companies', permission: 'studentCompanies', label: 'Kurum Rehberi', icon: 'companies' },
  { href: '/student/profile', permission: 'studentProfile', label: 'Profilim', icon: 'users' },
]

export const NAVIGATION_ITEMS: NavigationDefinition[] = [
  { href: '/dashboard', permission: 'dashboard', label: 'Çalışma alanı', icon: 'dashboard' },
  { href: '/academic/dashboard', permission: 'academicDashboard', label: 'Çalışma Alanı', icon: 'dashboard' },
  { href: '/academic/applications', permission: 'academicApplications', label: 'Başvuru Onayları', icon: 'internships' },
  { href: '/academic/evaluations', permission: 'academicEvaluations', label: 'Değerlendirmeler', icon: 'documents' },
  { href: '/academic/students', permission: 'academicStudents', label: 'Öğrenciler', icon: 'users' },
  { href: '/academic/document-types', permission: 'academicDocumentTypes', label: 'Belge Türleri', icon: 'documents' },
  { href: '/academic/resources', permission: 'academicResources', label: 'Yardımcı Dokümanlar', icon: 'documents' },
  { href: '/academic/announcements', permission: 'academicAnnouncements', label: 'Duyurular', icon: 'announcement' },
  { href: '/academic/companies', permission: 'academicCompanies', label: 'Firmalar', icon: 'companies' },
  { href: '/academic/archive', permission: 'academicArchive', label: 'Staj Arşivi', icon: 'internships' },
  { href: '/academic/profile', permission: 'academicProfile', label: 'Profilim', icon: 'users' },
  { href: '/admin-staff/dashboard', permission: 'adminStaffDashboard', label: 'Çalışma Alanı', icon: 'dashboard' },
  { href: '/admin-staff/sgk-queue', permission: 'adminStaffSgkQueue', label: 'SGK Kuyruğu', icon: 'shield' },
  { href: '/admin-staff/internships', permission: 'adminStaffInternships', label: 'Staj Arşivi', icon: 'internships' },
  { href: '/admin-staff/companies', permission: 'adminStaffCompanies', label: 'Firmalar', icon: 'companies' },
  { href: '/admin-staff/announcements', permission: 'adminStaffAnnouncements', label: 'Duyurular', icon: 'announcement' },
  { href: '/internships', permission: 'internships', label: 'Stajlar', studentLabel: 'Stajlarım', icon: 'internships' },
  { href: '/calendar', permission: 'calendar', label: 'Akademik takvim ve tatiller', icon: 'calendar' },
  { href: '/profile', permission: 'profileNav', label: 'Profilim', icon: 'users' },
  { href: '/staj-islemleri', permission: 'studentOperations', label: 'Staj işlemleri', icon: 'documents' },
  { href: '/companies', permission: 'companies', label: 'Firmalar', icon: 'companies' },
  { href: '/document-types', permission: 'studentDocumentTypes', label: 'Belge türleri', icon: 'documents' },
  { href: '/users', permission: 'users', label: 'Kullanıcılar', icon: 'users' },
  { href: '/departments', permission: 'departments', label: 'Bölümler', icon: 'departments' },
  { href: '/system-configs', permission: 'systemConfigs', label: 'Sistem ayarları', icon: 'settings' },
  { href: '/admin/reports', permission: 'adminReports', label: 'Raporlar', icon: 'documents' },
  { href: '/announcements', permission: 'announcements', label: 'Duyurular', icon: 'announcement' },
]

export function getVisibleNavigationItems(role: UserRole, hasActiveInternship = false) {
  const items = role === 'STUDENT' ? STUDENT_NAVIGATION_ITEMS : NAVIGATION_ITEMS

  return items.filter((item) => {
    if (role === 'STUDENT' && item.href === '/student/apply' && hasActiveInternship) {
      return false
    }
    return canAccessRoute(item.permission, role)
  })
}
