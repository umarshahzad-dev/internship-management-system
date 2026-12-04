import { FileSignature, Send, Upload } from 'lucide-react'
import { Badge, Button, Panel } from '../../../components/ui'
import type { EvaluationDetail } from '../api'
import { CRITERIA_LABELS, formatGrade } from '../model/evaluation-grades'

interface AcademicEmployerEvaluationSummaryProps {
  evaluation: EvaluationDetail['evaluation']
  isResending: boolean
  onResend: () => void
  onManualUpload: () => void
}

export function EmployerEvaluationStatusBadge({ status }: { status: string }) {
  switch (status) {
    case 'SUBMITTED':
      return <Badge variant="success">İşveren Puanladı</Badge>
    case 'MANUAL':
    case 'MANUAL_OVERRIDE':
      return <Badge variant="info">Elden Teslim Edildi</Badge>
    case 'PENDING':
    default:
      return <Badge variant="warning">İşveren Bekleniyor</Badge>
  }
}

export function AcademicEmployerEvaluationSummary({
  evaluation,
  isResending,
  onResend,
  onManualUpload,
}: AcademicEmployerEvaluationSummaryProps) {
  return (
    <Panel>
      <div className="flex items-center justify-between border-b pb-3">
        <div className="flex items-center gap-2">
          <FileSignature className="h-4 w-4 text-navy" />
          <h3 className="text-sm font-bold text-navy">İşveren Sicil Fişi</h3>
        </div>
        {evaluation ? (
          <EmployerEvaluationStatusBadge status={evaluation.method} />
        ) : (
          <Badge variant="warning">Bekleniyor</Badge>
        )}
      </div>

      <div className="mt-4 space-y-3">
        {evaluation ? (
          <>
            <div className="text-xs bg-gray-50 p-3 rounded border border-gray-100 space-y-1">
              <p><strong className="text-gray-600">Değerlendiren:</strong> {evaluation.employerName}</p>
              <p><strong className="text-gray-600">Yöntem:</strong> {evaluation.method === 'MANUAL_OVERRIDE' ? 'Elden Teslim (Taranmış)' : 'Dijital Onay'}</p>
              {evaluation.submittedAt && (
                <p><strong className="text-gray-600">Tarih:</strong> {new Date(evaluation.submittedAt).toLocaleDateString('tr-TR')}</p>
              )}
            </div>

            <div className="space-y-2 text-xs">
              {Object.entries(CRITERIA_LABELS).map(([key, label]) => {
                const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())
                const grade = evaluation.grades?.[key] ?? evaluation.grades?.[camelKey]
                return (
                  <div key={key} className="flex items-center justify-between py-1 border-b border-gray-50">
                    <span className="text-gray-600 truncate pr-2">{label}</span>
                    <span className="font-bold text-navy bg-navy/5 px-2 py-0.5 rounded">
                      {formatGrade(grade)}
                    </span>
                  </div>
                )
              })}
            </div>
          </>
        ) : (
          <div className="py-6 text-center space-y-3">
            <p className="text-xs text-gray-500">
              İşveren henüz dijital değerlendirme bağlantısını onaylamadı.
            </p>
            <Button
              variant="outline"
              onClick={onResend}
              disabled={isResending}
              className="w-full flex items-center justify-center gap-1.5"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Değerlendirme Linkini Yeniden Gönder</span>
            </Button>
          </div>
        )}

        <div className="pt-2 border-t">
          <Button
            variant="secondary"
            onClick={onManualUpload}
            className="w-full flex items-center justify-center gap-1.5 text-xs"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Elden Sicil Fişi Yükle</span>
          </Button>
        </div>
      </div>
    </Panel>
  )
}
