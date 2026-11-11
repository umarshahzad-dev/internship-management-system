import { Button, Modal, Textarea } from '../../../components/ui'

interface EvaluationFinalizationModalProps {
  open: boolean
  result: 'PASS' | 'FAIL'
  note: string
  isPending: boolean
  onNoteChange: (note: string) => void
  onClose: () => void
  onConfirm: () => void
}

export function EvaluationFinalizationModal({
  open,
  result,
  note,
  isPending,
  onNoteChange,
  onClose,
  onConfirm,
}: EvaluationFinalizationModalProps) {
  const isPassing = result === 'PASS'

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isPassing ? 'Stajı Başarılı (GEÇTİ) Kesinleştir' : 'Stajı Başarısız (KALDI) Kesinleştir'}
    >
      <div className="space-y-4">
        <div
          className={`p-3 rounded-lg border text-xs ${isPassing ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red/10 border-red/20 text-red'}`}
        >
          <strong>Önemli Uyarı:</strong> Bu işlem geri alınamaz! Öğrencinin stajı{' '}
          {isPassing ? 'TAMAMLANDI' : 'REDDEDİLDİ'} olarak kaydedilecektir.
        </div>

        <Textarea
          label="Komisyon Değerlendirme Notu (İsteğe Bağlı)"
          rows={3}
          value={note}
          onChange={(event) => onNoteChange(event.target.value)}
          placeholder="Örn: 20 iş günü başarıyla tamamlanmıştır…"
        />

        <div className="flex justify-end gap-2 border-t pt-3">
          <Button variant="outline" onClick={onClose}>
            Vazgeç
          </Button>
          <Button
            variant={isPassing ? 'primary' : 'danger'}
            onClick={onConfirm}
            disabled={isPending}
          >
            {isPassing ? 'Onayla ve Kesinleştir' : 'Reddet ve Kesinleştir'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
