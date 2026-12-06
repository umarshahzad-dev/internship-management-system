import { Button, Modal, Textarea } from '../../../components/ui'

interface EvaluationRevisionModalProps {
  open: boolean
  reason: string
  isPending: boolean
  onReasonChange: (reason: string) => void
  onClose: () => void
  onSubmit: () => void
}

export function EvaluationRevisionModal({
  open,
  reason,
  isPending,
  onReasonChange,
  onClose,
  onSubmit,
}: EvaluationRevisionModalProps) {
  return (
    <Modal open={open} onClose={onClose} title="Staj Defteri Düzeltme Talebi">
      <div className="space-y-4">
        <p className="text-xs text-gray-600">
          Öğrencinin staj defteri günlük kayıtları düzeltmeye açılacak ve belirttiğiniz gerekçe öğrenciye bildirilecektir (en az 10 karakter).
        </p>

        <Textarea
          label="Düzeltme Gerekçesi *"
          rows={4}
          value={reason}
          onChange={(event) => onReasonChange(event.target.value)}
          placeholder="Örn: 3. ve 4. günlerde yapılan teknik işlemler detaylandırılmalıdır…"
        />

        <div className="flex justify-end gap-2 border-t pt-3">
          <Button variant="outline" onClick={onClose}>
            Vazgeç
          </Button>
          <Button variant="primary" onClick={onSubmit} disabled={isPending}>
            Düzeltme Talebini Gönder
          </Button>
        </div>
      </div>
    </Modal>
  )
}
