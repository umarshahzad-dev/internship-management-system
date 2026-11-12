export type ArchiveResultFilter = 'ALL' | 'PASS' | 'FAIL'

export interface ArchiveFilterParams {
  search: string | undefined
  result: 'PASS' | 'FAIL' | undefined
  termId: string | undefined
}

export function buildArchiveFilterParams(filters: {
  search: string
  result: ArchiveResultFilter
  termId: string
}): ArchiveFilterParams {
  return {
    search: filters.search.trim() || undefined,
    result: filters.result === 'ALL' ? undefined : filters.result,
    termId: filters.termId.trim() || undefined,
  }
}
