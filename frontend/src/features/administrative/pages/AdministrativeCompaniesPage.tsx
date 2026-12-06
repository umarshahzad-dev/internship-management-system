import { useState } from 'react'
import {
  DataToolbar,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  Panel,
  Pagination,
  Table,
} from '../../../components/ui'
import type { TableColumn } from '../../../components/ui/Table'
import { DocumentTitle } from '../../../components/ui'
import {
  filterDepartmentCompanies,
  paginateDepartmentCompanies,
} from '../model/department-companies'
import type { DepartmentCompanyItem } from '../model/department-companies'
import { useAdministrativeCompanyDirectory } from '../hooks'

const companyColumns: TableColumn<DepartmentCompanyItem>[] = [
  {
    key: 'name',
    header: 'FİRMA ADI',
    render: (company) => (
      <span className="font-semibold text-navy">{company.name}</span>
    ),
  },
  {
    key: 'taxNumber',
    header: 'VERGİ NO',
    render: (company) => (
      <span className="tabular-nums text-gray-700">{company.taxNumber}</span>
    ),
  },
  {
    key: 'sgkNumber',
    header: 'SGK NO',
    render: (company) => (
      <span className="tabular-nums text-gray-700">{company.sgkNumber}</span>
    ),
  },
  {
    key: 'city',
    header: 'ŞEHİR',
    render: (company) => (
      <span className="text-gray-700">{company.city}</span>
    ),
  },
]

export function AdministrativeCompaniesPage() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 15

  const query = useAdministrativeCompanyDirectory()

  const allCompanies = query.data ?? []

  const filteredCompanies = filterDepartmentCompanies(allCompanies, search)
  const { totalPages, pageItems } = paginateDepartmentCompanies(filteredCompanies, page, pageSize)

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
                columns={companyColumns}
                data={pageItems}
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
