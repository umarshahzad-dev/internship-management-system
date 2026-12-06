import { useQuery } from '@tanstack/react-query'
import { fetchSystemConfigs } from '../api/system-configs'

export function useSystemConfigsQuery(input: {
  isAdmin: boolean
  departmentId: string
  role: string
  search: string
  page: number
  pageSize: number
}) {
  return useQuery({
    queryKey: [
      'system-configs',
      {
        departmentId: input.departmentId,
        role: input.role,
        search: input.search,
        page: input.page,
        pageSize: input.pageSize,
      },
    ],
    queryFn: () =>
      fetchSystemConfigs({
        isAdmin: input.isAdmin,
        departmentId: input.departmentId,
        search: input.search,
        page: input.page,
        pageSize: input.pageSize,
      }),
  })
}
