import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { DataToolbar, EmptyState, ErrorState, LoadingState, PageHeader, Panel, Pagination, Table } from '../../../components/ui'
import { api, unwrapPaginated } from '../../../lib/api'
import { DocumentTitle } from '../../../routes/pages'

interface DepartmentCompanyItem {
  name: string
  taxNumber: string
  sgkNumber: string
  city: string
}

export function AdministrativeCompaniesPage() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 15

  const query = useQuery({
    queryKey: ['sgk', 'administrative', 'department-companies'],
    queryFn: async () => {
      const response = await api.get<Array<{ companyName?: string; taxNumber?: string; sgkNumber?: string | null; city?: string | null }>>('/sgk', {
        params: { pageSize: 300 },
      })
      const items = unwrapPaginated(response.data)
      const uniqueMap = new Map<string, DepartmentCompanyItem>()
      items.forEach((item) => {
        const key = item.taxNumber || item.companyName || ''
        if (key && !uniqueMap.has(key)) {
          uniqueMap.set(key, {
            name: item.companyName || '—',
            taxNumber: item.taxNumber || '—',
            sgkNumber: item.sgkNumber || '—',
            city: item.city || '—',
          })
        }
      })
      return Array.from(uniqueMap.values()).sort((a, b) => a.name.localeCompare(b.name, 'tr-TR'))
    },
  })

  const allCompanies = query.data ?? []

  const filteredCompanies = allCompanies.filter((company) => {
    const q = search.trim().toLocaleLowerCase('tr-TR')
    if (!q) return true
    return (
      company.name.toLocaleLowerCase('tr-TR').includes(q) ||
      company.taxNumber.includes(q) ||
      company.sgkNumber.toLocaleLowerCase('tr-TR').includes(q) ||
      company.city.toLocaleLowerCase('tr-TR').includes(q)
    )
  })

  const totalPages = Math.max(1, Math.ceil(filteredCompanies.length / pageSize))
  const paginatedCompanies = filteredCompanies.slice((page - 1) * pageSize, page * pageSize)

  const columns = [
    {
      key: 'name',
      header: 'FİRMA ADI',
      render: (c: DepartmentCompanyItem) => <span className="font-semibold text-navy">{c.name}</span>,
    },
    {
      key: 'taxNumber',
      header: 'VERGİ NO',
      render: (c: DepartmentCompanyItem) => <span className="tabular-nums text-gray-700">{c.taxNumber}</span>,
    },
    {
      key: 'sgkNumber',
      header: 'SGK NO',
      render: (c: DepartmentCompanyItem) => <span className="tabular-nums text-gray-700">{c.sgkNumber}</span>,
    },
    {
      key: 'city',
      header: 'ŞEHİR',
      render: (c: DepartmentCompanyItem) => <span className="text-gray-700">{c.city}</span>,
    },
  ]

  return (
    <>
      <DocumentTitle title="Firmalar" />
      <PageHeader
        title="Firmalar"
        description="Bölümünüz stajyerlerinin staj yürüttüğü kurum ve firmaların salt okunur listesi."
        backHref="/admin-staff/dashboard"
        backLabel="Çalışma alanına dön"
      />

      <Panel>
        <DataToolbar
          search={{
            value: search,
            onChange: (val) => {
              setSearch(val)
              setPage(1)
            },
            placeholder: 'Firma adı, vergi no veya şehir ara…',
          }}
        />

        {query.isLoading ? (
          <LoadingState label="Firmalar yükleniyor" />
        ) : query.isError ? (
          <ErrorState
            title="Firmalar alınamadı"
            message="Kayıtlar yüklenirken bir hata oluştu."
            onRetry={() => void query.refetch()}
          />
        ) : filteredCompanies.length === 0 ? (
          <EmptyState
            title="Firma bulunamadı"
            message={search ? 'Arama ölçütlerinize uygun firma kaydı bulunamadı.' : 'Bölümünüz staj kayıtlarında henüz kayıtlı firma yok.'}
          />
        ) : (
          <>
            <div className="mt-4 overflow-x-auto">
              <Table
                caption="Bölüm firma kayıtları"
                columns={columns}
                data={paginatedCompanies}
                rowKey={(c) => `${c.taxNumber}-${c.name}`}
              />
            </div>
            <Pagination
              className="mt-4 justify-end"
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </>
        )}
      </Panel>
    </>
  )
}
