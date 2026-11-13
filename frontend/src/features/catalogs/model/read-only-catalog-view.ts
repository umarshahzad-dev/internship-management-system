export type CatalogRecord = Record<string, unknown>

interface ReadOnlyCatalogViewInput {
  records: CatalogRecord[]
  search: string
  sort: string
  page: number
  pageSize: number
}

interface ReadOnlyCatalogView {
  rows: CatalogRecord[]
  pageRows: CatalogRecord[]
  totalPages: number
}

export function buildReadOnlyCatalogView({
  records,
  search,
  sort,
  page,
  pageSize,
}: ReadOnlyCatalogViewInput): ReadOnlyCatalogView {
  const rows = records
    .filter((row) =>
      Object.values(row).some((value) =>
        String(value ?? '')
          .toLocaleLowerCase('tr-TR')
          .includes(search.toLocaleLowerCase('tr-TR')),
      ),
    )
    .sort((a, b) =>
      String(a[sort] ?? '').localeCompare(String(b[sort] ?? ''), 'tr-TR', {
        numeric: true,
      }),
    )

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize))
  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize)

  return { rows, pageRows, totalPages }
}
