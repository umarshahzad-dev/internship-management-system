import { Badge, ErrorState, LoadingState, Panel } from '../../../components/ui'
import type { EmployerEvaluation } from '../api/internships'

interface QueryView<T> {
  data: T | undefined
  isLoading: boolean
  isError: boolean
  refetch: () => unknown
}

interface FinalGrade {
  employerScore: number
  academicScore: number
  finalScore: number
  letterGrade: string
}

interface InternshipReadOnlyResultsProps {
  evaluation: QueryView<EmployerEvaluation>
  finalGrade: QueryView<FinalGrade>
}

export function InternshipReadOnlyResults({
  evaluation,
  finalGrade,
}: InternshipReadOnlyResultsProps) {
  return (
    <>
      <Panel
        className="mt-4"
        title="İşveren değerlendirmesi"
        description="Notlandırma tamamlandığı için sonuçlar salt okunur olarak gösterilir."
      >
        {evaluation.isLoading ? (
          <LoadingState label="Değerlendirme yükleniyor" />
        ) : evaluation.isError ? (
          <ErrorState
            title="Değerlendirme alınamadı"
            message="Değerlendirme sonucu şu anda görüntülenemiyor."
            onRetry={() => void evaluation.refetch()}
          />
        ) : evaluation.data ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              {Object.entries(evaluation.data.grades).map(([key, value]) => (
                <div
                  key={key}
                  className="flex items-center justify-between border-b border-gray-100 py-2 text-sm"
                >
                  <span className="text-gray-600">{key}</span>
                  <Badge variant="success">{value}</Badge>
                </div>
              ))}
            </div>
            {evaluation.data.comments ? (
              <p className="mt-4 whitespace-pre-wrap text-sm text-gray-700">
                {evaluation.data.comments}
              </p>
            ) : null}
            <p className="mt-3 text-xs text-gray-500">
              İşveren: {evaluation.data.employerName} ·{' '}
              {new Date(evaluation.data.submittedAt).toLocaleDateString('tr-TR')}
            </p>
            {evaluation.data.employerLogsApprovedAt ? (
              <p className="mt-3 border-l-4 border-gold bg-gold/10 p-3 text-sm font-semibold text-navy">
                Günlük kayıtlar işveren tarafından dijital olarak onaylandı ·{' '}
                {new Date(
                  evaluation.data.employerLogsApprovedAt,
                ).toLocaleString('tr-TR')}
              </p>
            ) : null}
          </>
        ) : null}
      </Panel>

      <Panel
        className="mt-4"
        title="Final notu"
        description="Akademik değerlendirme sonucunuz."
      >
        {finalGrade.isLoading ? (
          <LoadingState label="Final notu yükleniyor" />
        ) : finalGrade.isError ? (
          <ErrorState
            title="Final notu alınamadı"
            message="Final notu şu anda görüntülenemiyor."
            onRetry={() => void finalGrade.refetch()}
          />
        ) : finalGrade.data ? (
          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <p className="text-xs uppercase text-gray-500">İşveren</p>
              <p className="mt-1 text-lg font-bold text-navy">
                {finalGrade.data.employerScore}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase text-gray-500">Akademik</p>
              <p className="mt-1 text-lg font-bold text-navy">
                {finalGrade.data.academicScore}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase text-gray-500">Final</p>
              <p className="mt-1 text-lg font-bold text-navy">
                {finalGrade.data.finalScore}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase text-gray-500">Harf</p>
              <p className="mt-1 text-lg font-bold text-red">
                {finalGrade.data.letterGrade}
              </p>
            </div>
          </div>
        ) : null}
      </Panel>
    </>
  )
}
