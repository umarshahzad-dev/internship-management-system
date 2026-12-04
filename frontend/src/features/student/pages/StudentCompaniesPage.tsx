import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Building2, Search, ChevronLeft, ChevronRight } from 'lucide-react'
import { DocumentTitle } from '../../../components/ui'
import type { StudentCompany } from '../types'
import { fetchStudentCompanies, type StudentCompaniesResponse } from '../api/companies'
import { StudentCompanyDetailModal } from '../components/StudentCompanyDetailModal'
import { StudentCompanyList } from '../components/StudentCompanyList'

export function StudentCompaniesPage() {
  const [search, setSearch] = useState('')
  const [city, setCity] = useState('')
  const [industry, setIndustry] = useState('')
  const [page, setPage] = useState(1)
  const [selectedCompany, setSelectedCompany] = useState<StudentCompany | null>(null)
  const limit = 12

  const queryParams = new URLSearchParams()
  queryParams.set('page', String(page))
  queryParams.set('limit', String(limit))
  if (search.trim()) queryParams.set('search', search.trim())
  if (city.trim()) queryParams.set('city', city.trim())
  if (industry.trim()) queryParams.set('industry', industry.trim())

  const { data, isLoading } = useQuery<StudentCompaniesResponse>({
    queryKey: ['student', 'companies', queryParams.toString()],
    queryFn: () => fetchStudentCompanies(queryParams.toString()),
  })

  const companies: StudentCompany[] = data?.data || data?.items || []
  const total = data?.meta?.total ?? data?.total ?? 0
  const totalPages = data?.meta?.totalPages ?? Math.ceil(total / limit) ?? 1

  return (
    <div className="space-y-6">
      <DocumentTitle title="Kurum Rehberi" />

      {/* Header */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-navy">Kurum ve Firma Rehberi</h1>
        <p className="text-xs text-gray-500 mt-1">
          Daha önce öğrencilerimizin staj yaptığı veya sistemde doğrulanmış firmaları inceleyebilirsiniz.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-4 rounded-2xl bg-white border border-gray-200 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Firma adına veya sektöre göre ara..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            className="w-full rounded-xl border border-gray-300 pl-10 pr-3 py-2 text-xs focus:border-navy focus:outline-none focus:ring-1 focus:ring-navy"
          />
        </div>

        <input
          type="text"
          placeholder="Şehir filtrele..."
          value={city}
          onChange={(e) => {
            setCity(e.target.value)
            setPage(1)
          }}
          className="w-full sm:w-40 rounded-xl border border-gray-300 px-3 py-2 text-xs focus:border-navy focus:outline-none focus:ring-1 focus:ring-navy"
        />

        <input
          type="text"
          placeholder="Sektör filtrele..."
          value={industry}
          onChange={(e) => {
            setIndustry(e.target.value)
            setPage(1)
          }}
          className="w-full sm:w-40 rounded-xl border border-gray-300 px-3 py-2 text-xs focus:border-navy focus:outline-none focus:ring-1 focus:ring-navy"
        />
      </div>

      {/* Grid of Companies */}
      {isLoading ? (
        <div className="flex h-48 items-center justify-center rounded-2xl border border-gray-200 bg-white">
          <div className="flex items-center gap-3 text-sm text-gray-500">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-navy border-t-transparent" />
            Firmalar yükleniyor...
          </div>
        </div>
      ) : companies.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-gray-200 shadow-sm">
          <Building2 className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-navy">Firma Bulunamadı</h3>
          <p className="text-xs text-gray-400 mt-1">Arama kriterlerine uygun firma bulunamadı.</p>
        </div>
      ) : (
        <StudentCompanyList companies={companies} onSelect={setSelectedCompany} />
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-6 py-4 bg-white rounded-2xl border border-gray-200 shadow-sm">
          <span className="text-xs text-gray-500">
            Toplam {total} firmadan {(page - 1) * limit + 1} - {Math.min(page * limit, total)} arası
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs font-semibold text-gray-700 px-2">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
              className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {selectedCompany && (
        <StudentCompanyDetailModal
          company={selectedCompany}
          onClose={() => setSelectedCompany(null)}
        />
      )}
    </div>
  )
}
