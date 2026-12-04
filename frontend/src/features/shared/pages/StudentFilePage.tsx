import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import {
  DocumentPreviewModal,
  EmptyState,
  ErrorState,
  LoadingState,
  Panel,
} from '../../../components/ui'
import { DocumentTitle } from '../../../components/ui'
import { fetchStudentFile } from '../api/student-file'
import type { StudentFileDocument } from '../api/student-file'
import { StudentFileInternshipCard } from '../components/StudentFileInternshipCard'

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
            <StudentFileInternshipCard
              key={internship.id}
              internship={internship}
              onPreview={setPreview}
            />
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
