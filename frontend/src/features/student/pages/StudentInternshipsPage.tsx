import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { PlusCircle, Briefcase, Eye, ChevronLeft, ChevronRight } from 'lucide-react'
import { api } from '../../../lib/api'
import { DocumentTitle } from '../../../routes/pages'
import type { StudentInternshipListItem, StudentDashboardData } from '../types'

interface InternshipsResponse {
  data?: StudentInternshipListItem[]
  items?: StudentInternshipListItem[]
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

export function StudentInternshipsPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const limit = 10

  // Check active internship status to determine if "Yeni Staj Başlat" can be shown
  const { data: dashboardData } = useQuery<StudentDashboardData>({
    queryKey: ['student', 'dashboard'],
    queryFn: async () => {
      const res = await api.get<StudentDashboardData>('/student/dashboard')
      return res.data
    },
  })

  const { data: listData, isLoading } = useQuery<InternshipsResponse>({
    queryKey: ['student', 'internships', page],
    queryFn: async () => {
      const res = await api.get<InternshipsResponse>(
        `/student/internships?page=${page}&limit=${limit}`,
      )
      return res.data
    },
  })

  const hasActiveInternship = Boolean(dashboardData?.activeInternship)
  const internships: StudentInternshipListItem[] = listData?.data || listData?.items || []
  const total = listData?.meta?.total ?? listData?.total ?? 0
  const totalPages = listData?.meta?.totalPages ?? Math.ceil(total / limit) ?? 1

  return (
    <div className="space-y-6">
      <DocumentTitle title="Stajlarım" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-navy">Stajlarım</h1>
          <p className="text-xs text-gray-500 mt-1">
            Başvurduğunuz ve tamamladığınız tüm staj kayıtlarınızı buradan inceleyebilirsiniz.
          </p>
        </div>

        {!hasActiveInternship && (
          <button
            type="button"
            id="new-internship-btn"
            onClick={() => navigate('/student/apply')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy text-white text-sm font-bold hover:bg-navy-light transition shadow-sm shrink-0"
          >
            <PlusCircle className="h-4 w-4" />
            Yeni Staj Başlat
          </button>
        )}
      </div>

      {/* Table Panel */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex h-48 items-center justify-center">
            <div className="flex items-center gap-3 text-sm text-gray-500">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-navy border-t-transparent" />
              Staj kayıtları yükleniyor...
            </div>
          </div>
        ) : internships.length === 0 ? (
          <div className="p-12 text-center">
            <Briefcase className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-navy">Kayıtlı Stajınız Bulunmuyor</h3>
            <p className="text-xs text-gray-500 mt-1 mb-5">
              Henüz bir staj başvurusunda bulunmadınız.
            </p>
            {!hasActiveInternship && (
              <button
                type="button"
                onClick={() => navigate('/student/apply')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy text-white text-xs font-bold hover:bg-navy-light transition shadow-sm"
              >
                <PlusCircle className="h-4 w-4" />
                Başvuru Başlat
              </button>
            )}
          </div>
        ) : (
          <div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50/70 border-b border-gray-200 text-gray-500 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="py-3.5 px-6">Kurum / Firma</th>
                    <th className="py-3.5 px-6">Tarih Aralığı</th>
                    <th className="py-3.5 px-6">Durum</th>
                    <th className="py-3.5 px-6">Sonuç</th>
                    <th className="py-3.5 px-6 text-right">İşlemler</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {internships.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => navigate(`/student/internships/${item.id}`)}
                      className="hover:bg-gray-50/70 cursor-pointer transition"
                    >
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-navy text-sm">
                            {item.company?.name || item.companyName || 'Belirtilmedi'}
                          </p>
                          {item.company?.isVerified && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-100 text-emerald-800">
                              Doğrulanmış
                            </span>
                          )}
                        </div>
                        <p className="text-gray-400 text-[11px] mt-0.5">{item.company?.city}</p>
                      </td>

                      <td className="py-4 px-6 text-gray-700">
                        {new Date(item.startDate).toLocaleDateString('tr-TR')} –{' '}
                        {new Date(item.endDate).toLocaleDateString('tr-TR')}
                      </td>

                      <td className="py-4 px-6">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            item.status === 'COMPLETED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : item.status === 'REJECTED'
                              ? 'bg-rose-100 text-rose-800'
                              : item.status === 'ONGOING'
                              ? 'bg-blue-100 text-blue-800'
                              : item.status === 'REVISION_REQUESTED'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>

                      <td className="py-4 px-6">
                        {item.status === 'COMPLETED' ? (
                          <span className="font-bold text-emerald-700">BAŞARILI (PASS)</span>
                        ) : item.status === 'REJECTED' ? (
                          <span className="font-bold text-rose-700">BAŞARISIZ (FAIL)</span>
                        ) : (
                          <span className="text-gray-400">Devam Ediyor</span>
                        )}
                      </td>

                      <td className="py-4 px-6 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            navigate(`/student/internships/${item.id}`)
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-navy hover:bg-white transition"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Görüntüle
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
                <span className="text-xs text-gray-500">
                  Toplam {total} kayıttan {(page - 1) * limit + 1} -{' '}
                  {Math.min(page * limit, total)} arası gösteriliyor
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
          </div>
        )}
      </div>
    </div>
  )
}
