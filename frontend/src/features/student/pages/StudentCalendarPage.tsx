import { useQuery } from '@tanstack/react-query'
import { DocumentTitle } from '../../../components/ui'
import type { UpcomingCalendar } from '../types'
import { fetchStudentCalendar } from '../api/dashboard'
import { StudentCalendarOverview } from '../components/StudentCalendarOverview'

export function StudentCalendarPage() {
  const { data: calendar, isLoading } = useQuery<UpcomingCalendar>({
    queryKey: ['student', 'calendar'],
    queryFn: fetchStudentCalendar,
  })

  return (
    <div className="space-y-6">
      <DocumentTitle title="Akademik Takvim" />

      {/* Header */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-navy">Akademik Takvim ve Tatiller</h1>
        <p className="text-xs text-gray-500 mt-1">
          Bölümünüze ve üniversitenize ait staj başvuru pencereleri ve resmî tatil günleri listelenmektedir.
        </p>
      </div>

      {isLoading ? (
        <div className="flex h-48 items-center justify-center rounded-2xl border border-gray-200 bg-white">
          <div className="flex items-center gap-3 text-sm text-gray-500">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-navy border-t-transparent" />
            Takvim bilgileri yükleniyor...
          </div>
        </div>
      ) : (
        <StudentCalendarOverview calendar={calendar} />
      )}
    </div>
  )
}
