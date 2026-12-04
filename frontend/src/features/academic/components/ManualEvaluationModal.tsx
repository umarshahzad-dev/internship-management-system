import type { ChangeEventHandler } from 'react'
import { Button, Input, Modal, Select } from '../../../components/ui'
import { CRITERIA_LABELS, GRADE_OPTIONS } from '../model/evaluation-grades'

interface ManualEvaluationModalProps {
  open: boolean
  employerName: string
  hasExistingEvaluation?: boolean
  overrideReason?: string
  grades: Record<string, string>
  fileName: string
  isPending: boolean
  onEmployerNameChange: (name: string) => void
  onOverrideReasonChange?: (reason: string) => void
  onGradeChange: (criterion: string, grade: string) => void
  onFileUpload: ChangeEventHandler<HTMLInputElement>
  onClose: () => void
  onSubmit: () => void
}

export function ManualEvaluationModal({
  open,
  employerName,
  hasExistingEvaluation = false,
  overrideReason = '',
  grades,
  fileName,
  isPending,
  onEmployerNameChange,
  onOverrideReasonChange,
  onGradeChange,
  onFileUpload,
  onClose,
  onSubmit,
}: ManualEvaluationModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Elden Sicil Fişi Girişi ve Tarama Yükleme"
    >
      <div className="space-y-4">
        <p className="text-xs text-gray-600">
          İşverenin elden kapalı zarfta teslim ettiği staj sicil fişindeki yetkili adını ve notları sisteme giriniz. Taranmış PDF belgesini yükleyebilirsiniz.
        </p>

        <Input
          label="Değerlendiren İş Yeri Yetkilisi / Amir Adı *"
          value={employerName}
          onChange={(event) => onEmployerNameChange(event.target.value)}
          placeholder="Örn: Mehmet Özkan (Başmühendis)"
        />

        {hasExistingEvaluation && (
          <Input
            label="Mevcut Değerlendirmeyi Geçersiz Kılma Gerekçesi *"
            value={overrideReason}
            onChange={(event) => onOverrideReasonChange?.(event.target.value)}
            placeholder="En az 10 karakter gerekçe giriniz"
          />
        )}

        <div className="rounded-lg border p-4 bg-gray-50/50 space-y-3">
          <h4 className="text-xs font-bold text-navy uppercase">Kriter Notları</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {Object.entries(CRITERIA_LABELS).map(([key, label]) => (
              <div key={key}>
                <Select
                  label={label}
                  value={grades[key]}
                  onChange={(event) => onGradeChange(key, event.target.value)}
                  options={GRADE_OPTIONS}
                />
              </div>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Taranmış Sicil Fişi Belgesi (PDF, maks 10MB)
          </label>
          <input
            type="file"
            accept="application/pdf"
            onChange={onFileUpload}
            className="block w-full text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-navy file:text-white hover:file:bg-navy/90"
          />
          {fileName && <p className="mt-1 text-xs text-emerald-600">Seçilen dosya: {fileName}</p>}
        </div>

        <div className="flex justify-end gap-2 border-t pt-3">
          <Button variant="outline" onClick={onClose}>
            Vazgeç
          </Button>
          <Button variant="primary" onClick={onSubmit} disabled={isPending}>
            Kaydet ve Sisteme Aktar
          </Button>
        </div>
      </div>
    </Modal>
  )
}
