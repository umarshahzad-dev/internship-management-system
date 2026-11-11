import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { invalidateDomainQueries } from '../../lib/mutation-invalidation'
import { queryKeys } from '../../lib/query-keys'
import type { DailyLog } from './internship.types'
import {
  createDailyLog,
  fetchCompanies,
  fetchDailyLogs,
  fetchEmployerEvaluation,
  fetchFinalGrade,
  fetchInternship,
  fetchInternshipDocuments,
  fetchInternships,
  fetchRequiredDocumentTypes,
  postInternshipAction,
  updateDailyLog,
} from './api/internships'
import type { InternshipAction } from './api/internships'

export type { CompanyListItem, EmployerEvaluation } from './api/internships'

export function useInternships(departmentId?: string | null) {
  return useQuery({
    queryKey: [...queryKeys.internships.all, departmentId ?? 'self'],
    queryFn: () => fetchInternships(departmentId),
    enabled: departmentId !== null,
  })
}

export function useCompanies(enabled = true) {
  return useQuery({
    queryKey: queryKeys.companies.all,
    queryFn: fetchCompanies,
    enabled,
  })
}

export function useInternship(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.internships.detail(id ?? ''),
    queryFn: () => fetchInternship(id),
    enabled: Boolean(id),
  })
}

export function useDailyLogs(internshipId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.dailyLogs.list(internshipId ?? ''),
    queryFn: () => fetchDailyLogs(internshipId),
    enabled: Boolean(internshipId) && enabled,
  })
}

export function useInternshipDocuments(internshipId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: [...queryKeys.internships.detail(internshipId ?? ''), 'documents'],
    queryFn: () => fetchInternshipDocuments(internshipId),
    enabled: Boolean(internshipId) && enabled,
  })
}

export function useRequiredDocumentTypes(enabled = true) {
  return useQuery({
    queryKey: queryKeys.documentTypes.all,
    queryFn: fetchRequiredDocumentTypes,
    enabled,
  })
}

export function useEmployerEvaluation(internshipId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ['employer-evaluation', internshipId ?? ''],
    queryFn: () => fetchEmployerEvaluation(internshipId),
    enabled: Boolean(internshipId) && enabled,
  })
}

export function useFinalGrade(internshipId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ['final-grade', internshipId ?? ''],
    queryFn: () => fetchFinalGrade(internshipId),
    enabled: Boolean(internshipId) && enabled,
  })
}

export function useCreateDailyLog(internshipId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: Pick<DailyLog, 'logDate' | 'content'>) => createDailyLog(internshipId, payload),
    onSuccess: () => invalidateDomainQueries(queryClient, [queryKeys.dailyLogs.list(internshipId), queryKeys.internships.detail(internshipId)]),
  })
}

export function useUpdateDailyLog(internshipId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: string; logDate?: string; content?: string }) => updateDailyLog(id, payload),
    onSuccess: () => invalidateDomainQueries(queryClient, [queryKeys.dailyLogs.list(internshipId)]),
  })
}

export function useInternshipAction(internshipId: string, action: InternshipAction) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload?: Record<string, unknown>) => postInternshipAction(internshipId, action, payload),
    onSuccess: () => invalidateDomainQueries(queryClient, [queryKeys.internships.all, queryKeys.internships.detail(internshipId)]),
  })
}
