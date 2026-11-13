import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { FileDown, PlusCircle, Building2 } from 'lucide-react'
import { DocumentTitle } from '../../../routes/pages'
import { PipelineTracker } from '../components/PipelineTracker'
import { DynamicActionBanner } from '../components/DynamicActionBanner'
import { StudentDashboardUpdates } from '../components/StudentDashboardUpdates'
import { StudentActiveInternshipCard } from '../components/StudentActiveInternshipCard'
import type { StudentDashboardData } from '../types'
import { downloadRequiredInternshipDocument, fetchStudentDashboard } from '../api'

export function StudentDashboardPage() {
  const navigate = useNavigate()

  const { data, isLoading } = useQuery<StudentDashboardData>({
    queryKey: ['student', 'dashboard'],
    queryFn: fetchStudentDashboard,
  })

  const active = data?.activeInternship
  const history = data?.history || []
  const announcements = data?.announcements || []
  const upcomingCalendar = data?.upcomingCalendar

  // Function to download Zorunlu Staj Belgesi
  const handleDownloadZorunluBelge = async () => {
    try {
      const data = await downloadRequiredInternshipDocument()
      const url = window.URL.createObjectURL(new Blob([data], { type: 'application/pdf' }))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', 'zorunlu-staj-belgesi.pdf')
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch {
      window.open('/api/v1/student/documents/zorunlu-staj-belgesi', '_blank')
    }
  }

  return (
    <div className="space-y-6">
      <DocumentTitle title="Öğrenci Paneli" />

      {/* Header & Persistent CTA */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-red">
            KTUN STAJ YÖNETİM SİSTEMİ
          </span>
          <h1 className="text-2xl font-bold text-navy mt-1">Öğrenci Paneli</h1>
          <p className="text-xs text-gray-500 mt-1">
            Staj süreçlerinizi, başvurularınızı ve resmî belgelerinizi buradan takip edebilirsiniz.
          </p>
        </div>

        {/* Persistent CTA: Zorunlu Staj Belgesi İndir */}
        <button
          type="button"
          id="download-zorunlu-belge-btn"
          onClick={handleDownloadZorunluBelge}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-navy text-white text-sm font-bold hover:bg-navy-light transition shadow-sm shrink-0"
        >
          <FileDown className="h-4 w-4 text-white" />
          Zorunlu Staj Belgesi İndir
        </button>
      </div>

      {isLoading ? (
        <div className="flex h-48 items-center justify-center rounded-2xl border border-gray-200 bg-white">
          <div className="flex items-center gap-3 text-sm text-gray-500">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-navy border-t-transparent" />
            Öğrenci staj bilgileri yükleniyor...
          </div>
        </div>
      ) : active ? (
        /* Active Internship View */
        <div className="space-y-6">
          {/* Dynamic Action Banner */}
          <DynamicActionBanner
            internshipId={active.id}
            nextAction={active.nextAction}
            revisionNote={active.revisionNote}
          />

          {/* Pipeline Tracker */}
          <PipelineTracker status={active.status} />

          <StudentActiveInternshipCard
            internship={active}
            onOpen={(internshipId) => navigate(`/student/internships/${internshipId}`)}
          />
        </div>
      ) : (
        /* Empty State: No active internship */
        <div className="flex flex-col items-center justify-center p-12 bg-white rounded-2xl border border-gray-200 shadow-sm text-center">
          <div className="h-16 w-16 rounded-full bg-navy/5 flex items-center justify-center text-navy mb-4">
            <Building2 className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-bold text-navy">Aktif Staj Kaydınız Bulunmuyor</h3>
          <p className="text-xs text-gray-500 max-w-md mt-1 mb-6">
            Yeni bir yaz stajı yapmak için başvuru sihirbazını başlatabilir veya önceden Zorunlu Staj Belgenizi indirebilirsiniz.
          </p>
          <button
            type="button"
            id="start-new-application-btn"
            onClick={() => navigate('/student/apply')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-navy text-white text-sm font-bold hover:bg-navy-light transition shadow-md"
          >
            <PlusCircle className="h-4 w-4" />
            Yeni Başvuru Başlat
          </button>
        </div>
      )}

      <StudentDashboardUpdates
        announcements={announcements}
        upcomingCalendar={upcomingCalendar}
        history={history}
        onViewCalendar={() => navigate('/student/calendar')}
        onViewInternship={(internshipId) => navigate(`/student/internships/${internshipId}`)}
      />
    </div>
  )
}
