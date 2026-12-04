import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { ErrorState, LoadingState, PageHeader, Panel } from '../../../components/ui'
import { DocumentTitle } from '../../../components/ui'
import { fetchAdminInternship } from '../api/internships'
import { adminInternshipStatusLabels } from '../model/internship-status-labels'

export function AdminInternshipDetailPage() {
  const { id } = useParams()
  const query = useQuery({
    queryKey: ['admin', 'internships', id],
    queryFn: () => fetchAdminInternship(id!),
    enabled: Boolean(id),
  })

  return (
    <>
      <DocumentTitle title="Yönetici staj detayı" />
      <PageHeader
        title="Staj detayı"
        description="Yönetici görünümü — salt okunur erişim."
        backHref="/admin/internships"
        backLabel="Staj kayıtlarına dön"
      />
      {query.isLoading ? (
        <LoadingState label="Staj detayı yükleniyor" />
      ) : query.isError || !query.data ? (
        <ErrorState
          title="Staj detayı alınamadı"
          message="Kayıt bulunamadı veya görüntülenemiyor."
          onRetry={() => void query.refetch()}
        />
      ) : (
        <Panel title={`${query.data.studentName} · ${query.data.studentNumber ?? 'Öğrenci numarası yok'}`}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ['Bölüm', query.data.departmentName],
              ['Firma', query.data.companyName],
              ['Başlangıç', query.data.startDate],
              ['Bitiş', query.data.endDate],
              ['Durum', adminInternshipStatusLabels[query.data.status] ?? query.data.status],
              ['İşveren notu', query.data.employerGrade || 'N/A'],
              [
                'Akademik not',
                query.data.finalScore !== null && query.data.finalScore !== undefined
                  ? `${query.data.finalScore} (${query.data.letterGrade ?? '-'})`
                  : query.data.officialOutcome === 'PASS'
                    ? 'GEÇTİ'
                    : query.data.officialOutcome === 'FAIL'
                      ? 'KALDI'
                      : 'N/A',
              ],
            ].map(([label, value]) => (
              <div key={label} className="border-b border-gray-100 pb-2">
                <p className="text-xs uppercase tracking-wide text-gray-500">{label}</p>
                <p className="mt-1 font-semibold text-navy">{value}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 flex items-center gap-2 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Günlük kayıtlar, belgeler ve işveren değerlendirmesi yönetici rolüne kapalıdır.
          </div>
        </Panel>
      )}
    </>
  )
}
