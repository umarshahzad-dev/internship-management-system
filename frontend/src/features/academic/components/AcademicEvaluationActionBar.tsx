import { AlertTriangle, CheckCircle2, Clock, XCircle } from 'lucide-react'
import { Button } from '../../../components/ui'

type AcademicEvaluationActionBarProps = {
  canFinalize: boolean
  canRequestRevision?: boolean
  onRequestRevision: () => void
  onFinalize: (result: 'PASS' | 'FAIL') => void
}

export function AcademicEvaluationActionBar({
  canFinalize,
  canRequestRevision = true,
  onRequestRevision,
  onFinalize,
}: AcademicEvaluationActionBarProps) {
  const finalizationTitle = canFinalize
    ? undefined
    : 'İşveren değerlendirmesi tamamlanmadan staj tamamlanamaz.'

  return (
    <div className="sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-lg">
      <div className="flex items-center gap-2 text-xs text-gray-500">
        <Clock className="h-4 w-4 text-gray-400" />
        <span>
          Not: Kesinleştirme işlemi sonucunda öğrenciye e-posta ile sonuç bildirilecek ve staj kaydı kilitlenecektir.
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {!canFinalize && (
          <span className="text-xs text-amber-700 bg-amber-50 px-2.5 py-1.5 rounded-lg border border-amber-200 font-medium">
            İşveren değerlendirmesi tamamlanmadan staj tamamlanamaz.
          </span>
        )}

        <Button
          variant="outline"
          onClick={onRequestRevision}
          disabled={!canRequestRevision}
          className="flex items-center gap-1.5 text-navy border-gray-300 hover:bg-gray-50"
        >
          <AlertTriangle className="h-4 w-4 text-amber-600" />
          <span>Düzeltme İste</span>
        </Button>

        <Button
          variant="danger"
          onClick={() => onFinalize('FAIL')}
          className="flex items-center gap-1.5"
          disabled={!canFinalize}
          title={finalizationTitle}
        >
          <XCircle className="h-4 w-4" />
          <span>Kaldı (Başarısız)</span>
        </Button>

        <Button
          variant="primary"
          onClick={() => onFinalize('PASS')}
          className="flex items-center gap-1.5"
          disabled={!canFinalize}
          title={finalizationTitle}
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>Geçti (Başarılı)</span>
        </Button>
      </div>
    </div>
  )
}
