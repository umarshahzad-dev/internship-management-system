import { ArrowLeft } from 'lucide-react'
import { Button } from '../../../components/ui'
import { AcademicEvaluationDocumentActions } from './AcademicEvaluationDocumentActions'

type AcademicEvaluationDetailHeaderProps = {
  internshipId: string
  studentName?: string
  studentNumber?: string
  companyName?: string
  startDate?: string
  endDate?: string
  totalDays?: number
  isCompleted: boolean
  onBack: () => void
  onDownload: (url: string, filename: string) => void
  onPreview: (document: { url: string; filename: string }) => void
}

export function AcademicEvaluationDetailHeader({
  internshipId,
  studentName,
  studentNumber,
  companyName,
  startDate,
  endDate,
  totalDays,
  isCompleted,
  onBack,
  onDownload,
  onPreview,
}: AcademicEvaluationDetailHeaderProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b pb-4">
      <div className="flex items-center gap-3">
        <Button variant="outline" onClick={onBack} className="flex items-center gap-1.5">
          <ArrowLeft className="h-4 w-4" />
          <span>Listeye Dön</span>
        </Button>
        <div>
          <h1 className="text-lg font-bold text-navy">
            Staj Defteri ve Notlandırma: {studentName} ({studentNumber})
          </h1>
          <p className="text-xs text-gray-500">
            {companyName} · {startDate} &rarr; {endDate} ({totalDays} Günlük Kayıt)
          </p>
        </div>
      </div>

      <AcademicEvaluationDocumentActions
        internshipId={internshipId}
        studentNumber={studentNumber}
        isCompleted={isCompleted}
        onDownload={onDownload}
        onPreview={onPreview}
      />
    </div>
  )
}
