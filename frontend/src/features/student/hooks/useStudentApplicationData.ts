import { useQuery } from '@tanstack/react-query'
import type { StudentInternshipDetail } from '../types'
import {
  fetchStudentApplicationCalendar,
  fetchStudentApplicationDocumentTypes,
  fetchStudentApplicationInternship,
  fetchStudentApplicationProfile,
  fetchStudentCompanies,
} from '../api/application'
import type {
  StudentApplicationCalendar,
  StudentApplicationDocumentType,
  StudentApplicationProfile,
} from '../api/application'
import type { StudentCompany } from '../types'

export function useStudentApplicationData(internshipId: string | null) {
  const { data: companies = [] } = useQuery<StudentCompany[]>({
    queryKey: ['student', 'companies', 'select-list'],
    queryFn: fetchStudentCompanies,
  })

  const { data: calendarData } = useQuery<StudentApplicationCalendar>({
    queryKey: ['student', 'calendar'],
    queryFn: fetchStudentApplicationCalendar,
  })

  const { data: docTypes = [] } = useQuery<StudentApplicationDocumentType[]>({
    queryKey: ['student', 'document-types'],
    queryFn: async () => (await fetchStudentApplicationDocumentTypes())
      .filter((documentType) => documentType.source === 'EXTERNAL_UPLOAD'),
  })

  const { data: studentProfile } = useQuery<StudentApplicationProfile>({
    queryKey: ['student', 'profile'],
    queryFn: fetchStudentApplicationProfile,
  })

  const { data: existingData } = useQuery<StudentInternshipDetail>({
    queryKey: ['student', 'internship', internshipId],
    queryFn: async () => {
      if (!internshipId) throw new Error('No ID')
      return fetchStudentApplicationInternship(internshipId)
    },
    enabled: Boolean(internshipId),
  })

  return { companies, calendarData, docTypes, studentProfile, existingData }
}
