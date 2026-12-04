export interface PaginatedResult<T> {
  items: T[]
  page: number
  pageSize: number
  total: number
}

export interface PaginationParams {
  page: number
  pageSize: number
  skip: number
  take: number
}

export function parsePaginationParams(
  pageInput?: string | number,
  pageSizeInput?: string | number,
): PaginationParams {
  const parsedPage =
    typeof pageInput === 'number'
      ? Math.trunc(pageInput)
      : Number.parseInt(pageInput ?? '1', 10)
  const parsedPageSize =
    typeof pageSizeInput === 'number'
      ? Math.trunc(pageSizeInput)
      : Number.parseInt(pageSizeInput ?? '20', 10)

  const page = Math.max(1, parsedPage || 1)
  const pageSize = Math.min(100, Math.max(1, parsedPageSize || 20))

  return {
    page,
    pageSize,
    skip: (page - 1) * pageSize,
    take: pageSize,
  }
}

export function paginate<T>(
  items: T[],
  pageInput?: string,
  pageSizeInput?: string,
): PaginatedResult<T> {
  const { page, pageSize, skip, take } = parsePaginationParams(
    pageInput,
    pageSizeInput,
  )
  const total = items.length

  return {
    items: items.slice(skip, skip + take),
    page,
    pageSize,
    total,
  }
}
