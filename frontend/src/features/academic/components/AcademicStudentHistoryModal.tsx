import { Building2, Calendar } from 'lucide-react'
import { EmptyState, LoadingState, Modal } from '../../../components/ui'
import type { AcademicStudentHistory } from '../api/students'
import { AcademicInternshipStatusBadge } from './AcademicInternshipStatusBadge'

interface AcademicStudentHistoryModalProps {
  open: boolean
  isLoading: boolean
  history: AcademicStudentHistory | undefined
  onClose: () => void
}

export function AcademicStudentHistoryModal({
  open,
  isLoading,
  history,
  onClose,
}: AcademicStudentHistoryModalProps) {
  return (
    <Modal open={open} onClose={onClose} title="Öğrenci Staj Geçmişi">
      {isLoading ? (
        <LoadingState label="Staj geçmişi yükleniyor…" />
      ) : history ? (
        <div className="space-y-5">
          <div className="rounded-lg border bg-gray-50/70 p-4">
            <h3 className="text-sm font-bold text-navy">{history.student.fullName}</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Öğrenci No: {history.student.studentNumber} · E-posta: {history.student.email}
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Tüm Staj Kayıtları ({history.internships.length})
            </h4>

            {history.internships.length === 0 ? (
              <EmptyState title="Kayıt Yok" message="Bu öğrenciye ait staj başvurusu bulunmamaktadır." />
            ) : (
              <div className="divide-y rounded-lg border border-gray-200 bg-white">
                {history.internships.map((intern) => (
                  <div key={intern.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-navy" />
                        <span className="font-semibold text-sm text-navy">{intern.companyName}</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1 flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>{intern.startDate} &rarr; {intern.endDate}</span>
                        {intern.academicFinalizedAt && (
                          <span className="text-emerald-700 font-medium">
                            (Sonuç: {new Date(intern.academicFinalizedAt).toLocaleDateString('tr-TR')})
                          </span>
                        )}
                      </p>
                    </div>

                    <div><AcademicInternshipStatusBadge status={intern.status} /></div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </Modal>
  )
}
