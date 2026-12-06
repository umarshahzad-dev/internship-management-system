import { api, unwrapPaginated } from '../../../lib/api'

export async function fetchReadOnlyCatalog(
  endpoint: string,
): Promise<Array<Record<string, unknown>>> {
  const { data } = await api.get<
    Array<Record<string, unknown>> | { items: Array<Record<string, unknown>> }
  >(endpoint)
  return unwrapPaginated(data)
}
