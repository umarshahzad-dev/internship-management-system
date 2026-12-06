import { describe, expect, it } from 'vitest'
import {
  buildDepartmentCompanyList,
  filterDepartmentCompanies,
  paginateDepartmentCompanies,
} from './department-companies'

describe('department company list model', () => {
  it('keeps the first row by tax number, falls back to company name, and sorts with Turkish collation', () => {
    const companies = buildDepartmentCompanyList([
      { taxNumber: '10', companyName: 'Zeta', sgkNumber: null, city: null },
      { taxNumber: '20', companyName: 'Alpha', sgkNumber: 'SGK-20', city: 'Konya' },
      { taxNumber: '10', companyName: 'Duplicate Zeta', sgkNumber: 'SGK-other', city: 'Ankara' },
      { taxNumber: '', companyName: 'Beta', sgkNumber: '', city: '' },
      { taxNumber: '', companyName: '', sgkNumber: '', city: '' },
    ])

    expect(companies.map((company) => company.name)).toEqual(['Alpha', 'Beta', 'Zeta'])
    expect(companies[2]).toEqual({
      name: 'Zeta',
      taxNumber: '10',
      sgkNumber: '—',
      city: '—',
    })
    expect(companies[1]).toEqual({
      name: 'Beta',
      taxNumber: '—',
      sgkNumber: '—',
      city: '—',
    })
  })

  it('trims and Turkish-lowercases search across names, SGK numbers, and cities', () => {
    const companies = buildDepartmentCompanyList([
      { taxNumber: '12345', companyName: 'İzmir Elektrik', sgkNumber: 'SGK-1', city: 'İzmir' },
      { taxNumber: '67890', companyName: 'Ankara Makine', sgkNumber: 'SGK-2', city: 'Ankara' },
    ])

    expect(filterDepartmentCompanies(companies, ' İZMİR ').map((company) => company.name)).toEqual([
      'İzmir Elektrik',
    ])
    expect(filterDepartmentCompanies(companies, 'sgk-2').map((company) => company.name)).toEqual([
      'Ankara Makine',
    ])
    expect(filterDepartmentCompanies(companies, ' ').map((company) => company.name)).toEqual([
      'Ankara Makine',
      'İzmir Elektrik',
    ])
  })

  it('keeps a one-page minimum and slices the requested page', () => {
    const companies = buildDepartmentCompanyList(
      Array.from({ length: 16 }, (_, index) => ({
        taxNumber: String(index + 1).padStart(2, '0'),
        companyName: `Company ${String(index + 1).padStart(2, '0')}`,
      })),
    )

    expect(paginateDepartmentCompanies(companies, 1, 15)).toEqual({
      totalPages: 2,
      pageItems: companies.slice(0, 15),
    })
    expect(paginateDepartmentCompanies(companies, 2, 15)).toEqual({
      totalPages: 2,
      pageItems: [companies[15]],
    })
    expect(paginateDepartmentCompanies([], 1, 15)).toEqual({ totalPages: 1, pageItems: [] })
  })
})
