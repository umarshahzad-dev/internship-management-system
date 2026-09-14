import { useQuery } from '@tanstack/react-query'
import { Select } from '../../../components/ui'
import { api, unwrapPaginated } from '../../../lib/api'
import { queryKeys } from '../../../lib/query-keys'
import { useAdminDepartment } from '../../departments/department-context'

export function DepartmentSelector() {
  const { departmentId, setDepartmentId } = useAdminDepartment()
  const departments = useQuery({
    queryKey: queryKeys.departments.all,
    queryFn: async () => {
      const response = await api.get<{ items?: Array<{ id: string; name: string }> } | Array<{ id: string; name: string }>>('/departments', { params: { pageSize: 100 } })
      return unwrapPaginated(response.data)
    },
  })

  const departmentList = departments.data ?? []

  const options = departmentList.map((department) => ({
    value: department.id,
    label: department.name,
  }))

  return (
    <div className="w-full min-w-0 sm:w-48">
      <Select
        label="Bölüm kapsamı"
        value={departmentId ?? ''}
        onChange={(event) => setDepartmentId(event.target.value || null)}
        options={options}
        placeholder="Tüm Üniversite"
      />
    </div>
  )
}
