import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../../lib/api'
import { DocumentTitle } from '../../../routes/pages'
import {
  PageHeader,
  Panel,
  DataToolbar,
  Table,
  Pagination,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../../../components/ui'

interface AcademicCompanyItem {
  id: string
  name: string
  taxNumber: string
  sgkNumber: string | null
  city: string
}

export function AcademicCompaniesPage() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 15

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['academic', 'companies', search, page],
    queryFn: async () => {
      const res = await api.get<{
        items: AcademicCompanyItem[]
        total: number
        page: number
        limit: number
      }>('/academic/companies', {
        params: {
          search: search.trim() || undefined,
          page,
          limit: pageSize,
        },
      })
      return res.data
    },
  })

  const columns = [
    {
      key: 'name',
      header: 'FİRMA ADI',
      render: (c: AcademicCompanyItem) => (
        <span className="font-semibold text-navy">{c.name}</span>
      ),
    },
    {
      key: 'taxNumber',
      header: 'VERGİ NO',
      render: (c: AcademicCompanyItem) => (
        <span className="tabular-nums text-gray-700 font-mono text-xs">{c.taxNumber}</span>
      ),
    },
    {
      key: 'sgkNumber',
      header: 'SGK NO',
      render: (c: AcademicCompanyItem) => (
        <span className="tabular-nums text-gray-700 font-mono text-xs">
          {c.sgkNumber || '—'}
        </span>
      ),
    },
    {
      key: 'city',
      header: 'ŞEHİR',
      render: (c: AcademicCompanyItem) => (
        <span className="text-gray-700">{c.city}</span>
      ),
    },
  ]

  const totalPages = data ? Math.max(1, Math.ceil(data.total / pageSize)) : 1

  return (
    <>
      <DocumentTitle title="Bölüm Staj Firmaları" />
      <div className="space-y-6">
        <PageHeader
          title="Staj Yapılan Firmalar"
          description="Bölümünüz öğrencilerinin staj gerçekleştirdiği kurum ve işletmelerin salt okunur listesi."
          backHref="/academic/dashboard"
          backLabel="Çalışma alanına dön"
        />

        <Panel>
          <div className="mt-2">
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
          </div>

          {isLoading ? (
            <LoadingState label="Firma kayıtları yükleniyor…" />
          ) : isError ? (
            <ErrorState
              title="Firmalar alınamadı"
              message="Veriler yüklenirken bir hata meydana geldi."
              onRetry={() => void refetch()}
            />
          ) : data?.items.length === 0 ? (
            <EmptyState
              title="Firma bulunamadı"
              message="Arama kriterlerine uygun firma kaydı yok."
            />
          ) : (
            <div className="mt-4 space-y-4">
              <Table columns={columns} data={data?.items ?? []} />
              <Pagination
                page={page}
                totalPages={totalPages}
                onPageChange={setPage}
              />
            </div>
          )}
        </Panel>
      </div>
    </>
  )
}
