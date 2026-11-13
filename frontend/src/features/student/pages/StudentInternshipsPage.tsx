import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { PlusCircle, Briefcase } from 'lucide-react'
import { DocumentTitle } from '../../../routes/pages'
import type { StudentInternshipListItem, StudentDashboardData } from '../types'
import { fetchStudentDashboard } from '../api/dashboard'
import { fetchStudentInternships, type StudentInternshipsResponse } from '../api/internships'
import { StudentInternshipList } from '../components/StudentInternshipList'

export function StudentInternshipsPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const limit = 10

  // Check active internship status to determine if "Yeni Staj Başlat" can be shown
  const { data: dashboardData } = useQuery<StudentDashboardData>({
    queryKey: ['student', 'dashboard'],
    queryFn: fetchStudentDashboard,
  })

  const { data: listData, isLoading } = useQuery<StudentInternshipsResponse>({
    queryKey: ['student', 'internships', page],
    queryFn: () => fetchStudentInternships(page, limit),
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
          <StudentInternshipList
            internships={internships}
            total={total}
            page={page}
            totalPages={totalPages}
            limit={limit}
            onPageChange={setPage}
            onOpenInternship={(internshipId) => navigate(`/student/internships/${internshipId}`)}
          />
        )}
      </div>
    </div>
  )
}
