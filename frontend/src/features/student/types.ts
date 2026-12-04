export type NextActionType =
  | 'UPLOAD_DOCUMENTS'
  | 'WAIT_FOR_COMMISSION'
  | 'WAIT_FOR_SGK'
  | 'START_LOGGING'
  | 'LOGBOOK_READY'
  | 'WAIT_FOR_EMPLOYER'
  | 'WAIT_FOR_GRADING'
  | 'DONE'
  | 'REVISION_REQUIRED'

export interface ActiveInternshipSummary {
  id: string
  status: string
  startDate: string
  endDate: string
  totalWorkingDays: number
  companyName: string
  companyIsVerified: boolean
  nextAction: NextActionType
  revisionNote: string | null
  employerEvaluationStatus: 'PENDING' | 'SUBMITTED' | 'EXPIRED' | null
  employerTokenExpiresAt: string | null
}

export interface InternshipHistorySummary {
  id: string
  status: string
  companyName: string
  startDate: string
  endDate: string
  outcome: string | null
}

export interface StudentAnnouncement {
  id: string
  title: string
  content: string
  createdAt: string
  departmentId: string | null
}

export interface CalendarTerm {
  id: string
  termName: string
  applicationStart: string
  applicationEnd: string
  internshipStart: string
  internshipEnd: string
}

export interface CalendarHoliday {
  id: string
  name: string
  date: string
}

export interface UpcomingCalendar {
  terms: CalendarTerm[]
  holidays: CalendarHoliday[]
  activeWindow: {
    termName: string
    applicationStart: string
    applicationEnd: string
  } | null
}

export interface StudentDashboardData {
  activeInternship: ActiveInternshipSummary | null
  history: InternshipHistorySummary[]
  announcements: StudentAnnouncement[]
  upcomingCalendar: UpcomingCalendar
}

export interface StudentInternshipListItem {
  id: string
  status: string
  startDate: string
  endDate: string
  company?: {
    id?: string
    name: string
    isVerified: boolean
    city?: string
  }
  companyName?: string
  companyIsVerified?: boolean
  isRemote?: boolean
  academicFinalizedAt?: string | null
  academicNote?: string | null
  createdAt: string
}

export interface StudentInternshipDetail {
  id: string
  status: string
  startDate: string
  endDate: string
  isRemote: boolean
  isPaidInternship?: boolean
  scope: string[]
  scopeOtherNote: string | null
  totalWorkingDays: number
  hasInvalidDates?: boolean
  academicNote: string | null
  academicFinalizedAt: string | null
  isLogbookRevision?: boolean
  logbookRevisionReason?: string | null
  sgkStatus?: string | null
  company: {
    id: string
    name: string
    isVerified: boolean
    taxNumber: string
    city: string
    address: string
    industry: string
    contactEmail: string
    contactPhone: string | null
    website: string | null
  }
  supervisor: {
    fullName: string
    branch: string
    title: string
    email: string
  }
  documents: {
    id: string
    documentTypeId: string
    documentTypeName: string
    filePath: string
    originalFilename: string
    versionNumber: number
    status: string
    uploadedAt: string
  }[]
  statusHistory: {
    id: string
    fromStatus: string | null
    toStatus: string
    reason: string | null
    changedAt: string
  }[]
  employerEvaluation: {
    id: string
    employerName: string
    submittedAt: string
    grades: Record<string, number>
    comments: string | null
  } | null
  employerEvaluationStatus: 'PENDING' | 'SUBMITTED' | 'EXPIRED' | null
  employerTokenExpiresAt: string | null
}

export interface ExpectedWorkingDay {
  dayNumber: number
  date: string
  id: string | null
  isFilled: boolean
  isRevisionFlagged: boolean
  revisionNote: string | null
  department: string | null
  content: string
  attachmentStorageKey: string | null
  attachmentUrl?: string | null
}

export interface StudentProfileData {
  id: string
  firstName: string
  lastName: string
  fullName?: string
  email: string
  studentNumber: string
  department:
    | string
    | {
        id: string
        name: string
        code: string
      }
    | null
  faculty?: string
  tcKimlik?: string
  phone: string | null
  address: string | null
  profilePhotoPath?: string | null
}

export interface StudentResource {
  id: string
  title: string
  description: string
  filePath: string
  fileSize?: number | string | null
  sizeBytes?: number | string | null
  size?: number | string | null
  createdAt: string
}

export interface StudentCompany {
  id: string
  name: string
  taxNumber: string
  sgkNumber: string | null
  city: string
  address: string
  industry: string
  contactPhone: string | null
  contactEmail: string
  website: string | null
  isVerified: boolean
}

export interface InAppNotification {
  id: string
  recipientEmail: string
  subject: string
  body: string
  status: string
  createdAt: string
  sentAt: string | null
}
