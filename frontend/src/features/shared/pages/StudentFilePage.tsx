import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Download, Eye, FileText } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import {
  Badge,
  Button,
  DocumentPreviewModal,
  EmptyState,
  ErrorState,
  LoadingState,
  Panel,
} from '../../../components/ui'
import { DocumentTitle } from '../../../routes/pages'
import { fetchStudentFile } from '../api/student-file'
import type { StudentFileDocument } from '../api/student-file'

const labels: Record<string, string> = {
  DRAFT: 'Taslak',
  PENDING_COMMISSION: 'Komisyon bekliyor',
  APPROVED_PENDING_SGK: 'SGK bekliyor',
  ONGOING: 'Devam ediyor',
  EVALUATION: 'Değerlendirme',
  PENDING_EVALUATION: 'Değerlendirme',
  GRADED: 'Notlandırıldı',
  COMPLETED: 'Tamamlandı',
  REJECTED: 'Reddedildi',
  REVISION_REQUESTED: 'Revizyon',
}

export function StudentFilePage({
  audience,
}: {
  audience: 'academic' | 'admin-staff'
}) {
  const { id } = useParams<{ id: string }>()
  const [preview, setPreview] = useState<StudentFileDocument | null>(null)
  const query = useQuery({
    queryKey: ['student-file', audience, id],
    queryFn: () => fetchStudentFile(audience, id),
    enabled: Boolean(id),
  })

  if (query.isLoading) {
    return <LoadingState label="Öğrenci dosyası yükleniyor" />
  }

  if (query.isError || !query.data) {
    return (
      <ErrorState
        title="Öğrenci dosyası alınamadı"
        message="Kayıt yüklenirken bir hata oluştu."
        onRetry={() => void query.refetch()}
      />
    )
  }

  const { student, internships } = query.data

  return (
    <>
      <DocumentTitle title="Öğrenci Dosyası" />
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <Link
            to={audience === 'academic' ? '/academic/students' : '/admin-staff/sgk-queue'}
            className="inline-flex items-center gap-1 text-sm font-semibold text-navy hover:text-red"
          >
            <ArrowLeft className="h-4 w-4" />Geri dön
          </Link>
          <h1 className="text-xl font-bold text-navy">Öğrenci Dosyası</h1>
        </div>

        <Panel
          title="Öğrenci Bilgileri"
          description="Yetkiniz dahilindeki kurumsal öğrenci özeti."
        >
          <div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <span className="text-xs text-gray-500">Ad Soyad</span>
              <p className="font-semibold text-navy">
                {student.firstName} {student.lastName}
              </p>
            </div>
            <div>
              <span className="text-xs text-gray-500">Öğrenci No</span>
              <p className="font-semibold">{student.studentNumber || '—'}</p>
            </div>
            <div>
              <span className="text-xs text-gray-500">T.C. Kimlik No</span>
              <p className="font-semibold">{student.tcKimlik || '—'}</p>
            </div>
            <div>
              <span className="text-xs text-gray-500">Bölüm</span>
              <p className="font-semibold">{student.departmentName || '—'}</p>
            </div>
            <div>
              <span className="text-xs text-gray-500">E-posta</span>
              <p className="font-semibold break-all">{student.email}</p>
            </div>
            <div>
              <span className="text-xs text-gray-500">Telefon</span>
              <p className="font-semibold">{student.phone || '—'}</p>
            </div>
          </div>
        </Panel>

        {internships.length === 0 ? (
          <EmptyState
            title="Staj kaydı bulunamadı"
            message="Bu öğrenciye ait staj kaydı bulunmuyor."
          />
        ) : (
          internships.map((internship) => (
            <Panel
              key={internship.id}
              title={internship.companyName || 'Firma bilgisi yok'}
              description={`${internship.startDate} — ${internship.endDate}`}
              actions={
                <Badge variant="info">
                  {labels[internship.status] || internship.status}
                </Badge>
              }
            >
              <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">
                    Durum geçmişi
                  </h3>
                  <div className="space-y-2">
                    {internship.statusHistory.map((entry, index) => (
                      <div
                        key={`${entry.changedAt}-${index}`}
                        className="border-l-2 border-navy/20 pl-3 text-xs"
                      >
                        <p className="font-semibold text-navy">
                          {labels[entry.toStatus] || entry.toStatus}
                        </p>
                        <p className="text-gray-500">
                          {new Date(entry.changedAt).toLocaleString('tr-TR')}
                        </p>
                        {entry.reason ? (
                          <p className="text-gray-600">{entry.reason}</p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 text-xs">
                    <span className="font-semibold text-gray-500">SGK: </span>
                    {internship.sgkStatus || '—'}
                  </div>
                </div>

                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">
                    Belgeler
                  </h3>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {internship.documents.map((document, index) => (
                      <div
                        key={`${document.id || document.downloadUrl}-${index}`}
                        className="flex items-center justify-between gap-2 rounded border border-gray-200 p-2 text-xs"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <FileText className="h-4 w-4 shrink-0 text-navy" />
                          <span className="truncate">{document.name}</span>
                        </span>
                        <span className="flex shrink-0 gap-1">
                          <Button
                            variant="secondary"
                            className="px-2 py-1 text-[11px]"
                            onClick={() => setPreview(document)}
                          >
                            <Eye className="h-3 w-3" />Görüntüle
                          </Button>
                          <a
                            href={document.downloadUrl}
                            className="inline-flex items-center gap-1 rounded border border-gray-300 px-2 py-1 text-[11px] font-semibold text-navy"
                          >
                            <Download className="h-3 w-3" />İndir
                          </a>
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="rounded border border-gray-200 p-3 text-xs">
                      <p className="font-semibold text-gray-500">
                        İşveren değerlendirmesi
                      </p>
                      <p className="mt-1">
                        {internship.employerEvaluation
                          ? `${internship.employerEvaluation.employerName} · ${internship.employerEvaluation.method}`
                          : '—'}
                      </p>
                    </div>
                    <div className="rounded border border-gray-200 p-3 text-xs">
                      <p className="font-semibold text-gray-500">Akademik not</p>
                      <p className="mt-1 font-semibold text-navy">
                        {internship.finalGrade
                          ? `${internship.finalGrade.result}${internship.finalGrade.finalScore != null ? ` · ${internship.finalGrade.finalScore}` : ''}`
                          : '—'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </Panel>
          ))
        )}
      </div>

      <DocumentPreviewModal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        documentUrl={preview?.downloadUrl || ''}
        filename={preview?.name || 'belge'}
      />
    </>
  )
}
