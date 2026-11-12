export interface DepartmentCompanyItem {
  name: string
  taxNumber: string
  sgkNumber: string
  city: string
}

interface DepartmentCompanySource {
  companyName?: string
  taxNumber?: string
  sgkNumber?: string | null
  city?: string | null
}

export function buildDepartmentCompanyList(
  items: DepartmentCompanySource[],
): DepartmentCompanyItem[] {
  const uniqueCompanies = new Map<string, DepartmentCompanyItem>()

  items.forEach((item) => {
    const key = item.taxNumber || item.companyName || ''
    if (key && !uniqueCompanies.has(key)) {
      uniqueCompanies.set(key, {
        name: item.companyName || '—',
        taxNumber: item.taxNumber || '—',
        sgkNumber: item.sgkNumber || '—',
        city: item.city || '—',
      })
    }
  })

  return Array.from(uniqueCompanies.values()).sort((left, right) =>
    left.name.localeCompare(right.name, 'tr-TR'),
  )
}

export function filterDepartmentCompanies(
  companies: DepartmentCompanyItem[],
  search: string,
): DepartmentCompanyItem[] {
  return companies.filter((company) => {
    const query = search.trim().toLocaleLowerCase('tr-TR')
    if (!query) return true

    return (
      company.name.toLocaleLowerCase('tr-TR').includes(query) ||
      company.taxNumber.includes(query) ||
      company.sgkNumber.toLocaleLowerCase('tr-TR').includes(query) ||
      company.city.toLocaleLowerCase('tr-TR').includes(query)
    )
  })
}

export function paginateDepartmentCompanies(
  companies: DepartmentCompanyItem[],
  page: number,
  pageSize: number,
): { totalPages: number; pageItems: DepartmentCompanyItem[] } {
  const totalPages = Math.max(1, Math.ceil(companies.length / pageSize))
  const pageItems = companies.slice((page - 1) * pageSize, page * pageSize)

  return { totalPages, pageItems }
}
