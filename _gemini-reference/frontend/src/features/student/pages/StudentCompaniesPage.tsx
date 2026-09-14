import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Building2,
  Search,
  CheckCircle2,
  X,
  Phone,
  Mail,
  Globe,
  MapPin,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { api } from '../../../lib/api'
import { DocumentTitle } from '../../../routes/pages'
import type { StudentCompany } from '../types'

interface CompaniesResponse {
  data?: StudentCompany[]
  items?: StudentCompany[]
  meta?: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
  total?: number
  page?: number
  limit?: number
}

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

  const { data, isLoading } = useQuery<CompaniesResponse>({
    queryKey: ['student', 'companies', queryParams.toString()],
    queryFn: async () => {
      const res = await api.get<CompaniesResponse>(`/student/companies?${queryParams.toString()}`)
      return res.data
    },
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {companies.map((c) => (
            <div
              key={c.id}
              onClick={() => setSelectedCompany(c)}
              className="flex flex-col justify-between p-5 rounded-2xl border border-gray-200 bg-white shadow-sm hover:shadow-md hover:border-navy/30 cursor-pointer transition"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h4 className="text-sm font-bold text-navy truncate">{c.name}</h4>
                  {c.isVerified && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 shrink-0">
                      <CheckCircle2 className="h-3 w-3" />
                      Doğrulanmış
                    </span>
                  )}
                </div>

                <p className="text-xs text-gray-500 flex items-center gap-1 mb-1">
                  <MapPin className="h-3 w-3 text-gray-400" />
                  {c.city}
                </p>

                <p className="text-xs text-navy font-semibold mb-3">{c.industry}</p>
              </div>

              <div className="border-t border-gray-100 pt-3 flex items-center justify-between text-xs text-gray-400">
                <span>VKN: {c.taxNumber}</span>
                <span className="text-navy font-bold hover:underline">Detaylar</span>
              </div>
            </div>
          ))}
        </div>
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

      {/* Detail Modal */}
      {selectedCompany && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 animate-in fade-in-50">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-5 animate-in zoom-in-95">
            <div className="flex items-start justify-between gap-3 border-b border-gray-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-navy">{selectedCompany.name}</h3>
                  {selectedCompany.isVerified && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      Doğrulanmış
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-0.5">{selectedCompany.industry}</p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCompany(null)}
                className="text-gray-400 hover:text-navy p-1 rounded-lg hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-gray-50">
                  <span className="text-gray-400 block font-medium">Vergi Kimlik No:</span>
                  <p className="font-bold text-navy mt-0.5">{selectedCompany.taxNumber}</p>
                </div>
                <div className="p-3 rounded-xl bg-gray-50">
                  <span className="text-gray-400 block font-medium">SGK Sicil No:</span>
                  <p className="font-bold text-navy mt-0.5">
                    {selectedCompany.sgkNumber || 'Belirtilmedi'}
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-gray-50 space-y-2">
                <p className="flex items-center gap-2 text-gray-700">
                  <MapPin className="h-4 w-4 text-navy shrink-0" />
                  <span>
                    {selectedCompany.address}, {selectedCompany.city}
                  </span>
                </p>

                <p className="flex items-center gap-2 text-gray-700">
                  <Mail className="h-4 w-4 text-navy shrink-0" />
                  <a
                    href={`mailto:${selectedCompany.contactEmail}`}
                    className="text-navy font-bold hover:underline"
                  >
                    {selectedCompany.contactEmail}
                  </a>
                </p>

                {selectedCompany.contactPhone && (
                  <p className="flex items-center gap-2 text-gray-700">
                    <Phone className="h-4 w-4 text-navy shrink-0" />
                    <span>{selectedCompany.contactPhone}</span>
                  </p>
                )}

                {selectedCompany.website && (
                  <p className="flex items-center gap-2 text-gray-700">
                    <Globe className="h-4 w-4 text-navy shrink-0" />
                    <a
                      href={
                        selectedCompany.website.startsWith('http')
                          ? selectedCompany.website
                          : `https://${selectedCompany.website}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-navy font-bold hover:underline"
                    >
                      {selectedCompany.website}
                    </a>
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-gray-100 pt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedCompany(null)}
                className="px-5 py-2 rounded-xl bg-gray-100 text-xs font-bold text-gray-700 hover:bg-gray-200 transition"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
