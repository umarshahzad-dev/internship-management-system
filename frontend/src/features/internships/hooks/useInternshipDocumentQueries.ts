import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../../lib/query-keys'
import {
  fetchInternshipDocuments,
  fetchRequiredDocumentTypes,
} from '../api/documents'

export function useInternshipDocumentQueries(internshipId: string | undefined) {
  const documents = useQuery({
    queryKey: [...queryKeys.internships.detail(internshipId ?? ''), 'documents'],
    queryFn: () => fetchInternshipDocuments(String(internshipId)),
    enabled: Boolean(internshipId),
  })

  const documentTypes = useQuery({
    queryKey: queryKeys.documentTypes.all,
    queryFn: fetchRequiredDocumentTypes,
  })

  return { documents, documentTypes }
}
