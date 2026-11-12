import { api, unwrapPaginated } from '../../../lib/api'

export async function fetchDomainList(endpoint: string): Promise<unknown[]> {
  const { data } = await api.get<unknown[] | { items: unknown[] }>(endpoint)
  return unwrapPaginated(data)
}
