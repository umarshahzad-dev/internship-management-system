import { useQuery } from '@tanstack/react-query'
import { announcementApi, type AdministrativeAnnouncement } from '../../announcement'
import {
  fetchAdministrativeSgkQueue,
  fetchAdministrativeSgkRows,
  fetchSgkPage,
  type SgkListQueryParams,
} from '../../sgk'
import {
  buildDepartmentCompanyList,
  type DepartmentCompanyItem,
} from '../model/department-companies'

export function useAdministrativeDashboardRows<Row>() {
  return useQuery({
    queryKey: ['sgk', 'administrative', 'dashboard'],
    queryFn: () => fetchAdministrativeSgkRows<Row>(100),
  })
}

export function useAdministrativeCompanyDirectory() {
  return useQuery<DepartmentCompanyItem[]>({
    queryKey: ['sgk', 'administrative', 'department-companies'],
    queryFn: async () => {
      const items = await fetchAdministrativeSgkRows<{
        companyName?: string
        taxNumber?: string
        sgkNumber?: string | null
        city?: string | null
      }>(300)
      return buildDepartmentCompanyList(items)
    },
  })
}

export function useAdministrativeAnnouncements() {
  return useQuery<AdministrativeAnnouncement[]>({
    queryKey: ['announcements', 'administrative'],
    queryFn: announcementApi.listAdministrativePortal,
  })
}

export function useAdministrativeSgkQueue<Row>() {
  return useQuery({
    queryKey: ['sgk', 'administrative', 'queue'],
    queryFn: () => fetchAdministrativeSgkQueue<Row>(),
  })
}

export function useAdministrativeSgkQueuePage<Row>(params: SgkListQueryParams) {
  return useQuery({
    queryKey: ['sgk', 'administrative', 'queue', params],
    queryFn: () => fetchSgkPage<Row>(params),
  })
}
