interface SgkSearchFields {
  studentName?: string | null
  studentNumber?: string | null
  companyName?: string | null
}

export function matchesAdministrativeSgkSearch(
  row: SgkSearchFields,
  search: string,
): boolean {
  const query = search.trim().toLocaleLowerCase('tr-TR')

  return (
    !query ||
    (row.studentName?.toLocaleLowerCase('tr-TR').includes(query) ?? false) ||
    (row.studentNumber?.toLocaleLowerCase('tr-TR').includes(query) ?? false) ||
    (row.companyName?.toLocaleLowerCase('tr-TR').includes(query) ?? false)
  )
}
