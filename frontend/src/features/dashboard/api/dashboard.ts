import { api, unwrapPaginated } from '../../../lib/api'
import type { UserRole } from '../../auth/auth.types'

export async function fetchDashboardOperations(role: UserRole): Promise<Array<Record<string, unknown>>> {
  const endpoint = role === 'ADMIN' ? '/departments' : '/calendars'
  const { data } = await api.get<
    Array<Record<string, unknown>> | { items: Array<Record<string, unknown>> }
  >(endpoint)
  return unwrapPaginated(data)
}
