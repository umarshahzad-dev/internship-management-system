import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  ArrowLeft,
} from 'lucide-react'
import { DocumentTitle } from '../../../components/ui'
import { DocumentPreviewModal } from '../../../components/ui'
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog'
import { PipelineTracker } from '../components/PipelineTracker'
import { StudentInternshipDetailHeader } from '../components/StudentInternshipDetailHeader'
import { StudentInternshipStatusPanels } from '../components/StudentInternshipStatusPanels'
import type { StudentInternshipDetail } from '../types'
import { getInternshipDetailErrorMessage } from '../model/internship-detail-error'
import { useStudentInternshipDetailActions } from '../hooks'
import {
  fetchStudentInternshipDetail,
} from '../api/internship-detail'

export function StudentInternshipDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [showWithdrawConfirm, setShowWithdrawConfirm] = useState(false)
  const [previewDocument, setPreviewDocument] = useState<{ endpoint: string; filename: string } | null>(null)

  const { data: internship, isLoading, isError, error, refetch } = useQuery<StudentInternshipDetail>({
    queryKey: ['student', 'internship', id],
    queryFn: async () => {
      if (!id) throw new Error('ID is required')
      return fetchStudentInternshipDetail(id)
    },
    enabled: Boolean(id),
  })

  const { withdrawMutation, resendLinkMutation, downloadPdf } =
    useStudentInternshipDetailActions(id, refetch, () => setShowWithdrawConfirm(false))

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-gray-200 bg-white">
        <div className="flex items-center gap-3 text-sm text-gray-500">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-navy border-t-transparent" />
          Staj detayları yükleniyor...
        </div>
      </div>
    )
  }

  if (isError) {
    const errorMsg = getInternshipDetailErrorMessage(error) ||
      'Bu stajın tarihleri geçersiz. Komisyonla iletişime geçin.'
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-amber-200">
        <AlertTriangle className="h-8 w-8 text-amber-500 mx-auto mb-2" />
        <p className="text-sm font-semibold text-gray-800">{errorMsg}</p>
        <p className="text-xs text-gray-500 mt-1">Lütfen staj komisyonuyla iletişime geçin.</p>
        <button
          type="button"
          onClick={() => navigate('/student/internships')}
          className="mt-4 px-4 py-2 rounded-xl bg-navy text-white text-xs font-bold"
        >
          Stajlarıma Dön
        </button>
      </div>
    )
  }

  if (!internship) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-gray-200">
        <p className="text-sm text-gray-500">Staj kaydı bulunamadı.</p>
        <button
          type="button"
          onClick={() => navigate('/student/internships')}
          className="mt-4 px-4 py-2 rounded-xl bg-navy text-white text-xs font-bold"
        >
          Stajlarıma Dön
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <DocumentTitle title={`${internship.company?.name || 'Staj'} Detayı`} />

      {/* Invalid Dates Alert Banner */}
      {internship.hasInvalidDates && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold text-amber-900">Geçersiz Staj Tarihleri</h4>
            <p className="text-xs text-amber-700 mt-0.5">
              Bu stajın tarih aralığı geçersiz (başlangıç tarihi bitiş tarihinden sonra). Lütfen staj komisyonuyla iletişime geçin.
            </p>
          </div>
        </div>
      )}

      {/* Back button */}
      <button
        type="button"
        onClick={() => navigate('/student/internships')}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-navy transition"
      >
        <ArrowLeft className="h-4 w-4" />
        Staj Listesine Dön
      </button>

      <StudentInternshipDetailHeader
        internship={internship}
        onDownloadPdf={downloadPdf}
        onPreviewDocument={(document) => setPreviewDocument(document)}
      />
      <DocumentPreviewModal
        open={Boolean(previewDocument)}
        onClose={() => setPreviewDocument(null)}
        documentUrl={previewDocument?.endpoint || ''}
        filename={previewDocument?.filename || 'belge'}
        mimeType="application/pdf"
      />

      {/* Pipeline Tracker */}
      <PipelineTracker status={internship.status} />

      <StudentInternshipStatusPanels
        internship={internship}
        isWithdrawing={withdrawMutation.isPending}
        isResendingEmployerLink={resendLinkMutation.isPending}
        onWithdraw={() => setShowWithdrawConfirm(true)}
        onEditApplication={() => navigate(`/student/apply?id=${internship.id}`)}
        onStartNewInternship={() => navigate('/student/apply')}
        onResendEmployerLink={() => resendLinkMutation.mutate()}
        onLogbookSubmitted={() => void refetch()}
      />

      {/* Withdraw Confirm Dialog */}
      <ConfirmDialog
        open={showWithdrawConfirm}
        title="Başvuruyu Geri Çek"
        description="Staj başvurunuzu geri çekmek istediğinizden emin misiniz? Başvurunuz iptal edilecek ve yeni bir başvuru oluşturabileceksiniz."
        confirmLabel="Evet, Geri Çek"
        cancelLabel="Vazgeç"
        variant="danger"
        loading={withdrawMutation.isPending}
        onConfirm={() => withdrawMutation.mutate()}
        onCancel={() => setShowWithdrawConfirm(false)}
      />
    </div>
  )
}
