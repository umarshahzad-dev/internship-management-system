import { AlertCircle } from 'lucide-react'
import { Button, Input, Panel, Select, Textarea } from '../../../components/ui'
import { employerEvaluationCriteria } from '../../evaluations/model/evaluation-criteria'

interface EmployerEvaluationFormProps {
  employerName: string
  grades: Record<string, string>
  comments: string
  submitError: string
  showSubmitError: boolean
  isSubmitting: boolean
  isComplete: boolean
  onEmployerNameChange: (value: string) => void
  onGradeChange: (key: string, value: string) => void
  onCommentsChange: (value: string) => void
  onSubmit: () => void
}

export function EmployerEvaluationForm({
  employerName,
  grades,
  comments,
  submitError,
  showSubmitError,
  isSubmitting,
  isComplete,
  onEmployerNameChange,
  onGradeChange,
  onCommentsChange,
  onSubmit,
}: EmployerEvaluationFormProps) {
  return (
    <Panel
      title="Stajyer Değerlendirme Formu"
      description="Lütfen tüm kriterleri ve yetkili amir adını eksiksiz doldurunuz."
    >
      <div className="space-y-4 mt-3">
        <Input
          label="Yetkili Amir Adı Soyadı"
          value={employerName}
          onChange={(event) => onEmployerNameChange(event.target.value)}
          placeholder="Örn: Ahmet Yılmaz"
          required
        />

        <div className="space-y-3 pt-2 border-t border-gray-100">
          <span className="text-xs font-bold text-navy uppercase tracking-wider block">
            Değerlendirme Kriterleri (A: Pekiyi — E: Yetersiz)
          </span>

          <div className="space-y-2.5">
            {employerEvaluationCriteria.map(([key, label]) => (
              <div key={key} className="flex flex-col gap-1">
                <Select
                  label={label}
                  value={grades[key] ?? ''}
                  onChange={(event) => onGradeChange(key, event.target.value)}
                  options={[
                    { value: 'A', label: 'A — Pekiyi (5)' },
                    { value: 'B', label: 'B — İyi (4)' },
                    { value: 'C', label: 'C — Orta (3)' },
                    { value: 'D', label: 'D — Geçer (2)' },
                    { value: 'E', label: 'E — Yetersiz (1)' },
                  ]}
                  placeholder="Not seçiniz..."
                />
              </div>
            ))}
          </div>
        </div>

        <div className="pt-2 border-t border-gray-100">
          <Textarea
            label="İşveren Genel Görüş ve Yorumları (İsteğe Bağlı)"
            value={comments}
            onChange={(event) => onCommentsChange(event.target.value)}
            placeholder="Öğrencinin kurumdaki performansı hakkında görüşleriniz..."
            rows={3}
          />
        </div>

        {showSubmitError && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        <div className="pt-3 border-t border-gray-200">
          <Button
            variant="primary"
            className="w-full py-3 text-sm font-bold shadow-md"
            loading={isSubmitting}
            disabled={!isComplete || !employerName.trim()}
            onClick={onSubmit}
          >
            Değerlendirmeyi Gönder ve İmzala
          </Button>

          {!isComplete && (
            <p className="text-[11px] text-gray-400 text-center mt-2">
              Göndermek için tüm kriterlere not verilmeli ve yetkili adı girilmelidir.
            </p>
          )}
        </div>
      </div>
    </Panel>
  )
}
