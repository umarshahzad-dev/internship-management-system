import { Button, Modal, Textarea } from '../../../components/ui'

type AcademicApplicationReasonModalProps = {
  open: boolean
  type: 'REJECT' | 'REVISION'
  reason: string
  error: string | null
  isPending: boolean
  onReasonChange: (reason: string) => void
  onClose: () => void
  onSubmit: () => void
}

export function AcademicApplicationReasonModal({
  open,
  type,
  reason,
  error,
  isPending,
  onReasonChange,
  onClose,
  onSubmit,
}: AcademicApplicationReasonModalProps) {
  const isRejection = type === 'REJECT'

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isRejection ? 'Başvuruyu Reddet' : 'Düzeltme Talep Et'}
    >
      <div className="space-y-4">
        <p className="text-xs text-gray-600">
          {isRejection
            ? 'Öğrencinin staj başvurusu reddedilecektir. Lütfen resmi ret gerekçesini belirtiniz (en az 10 karakter).'
            : 'Öğrencinin başvuru formu düzenlemeye açılacak ve gerekçe e-posta ile iletilecektir (en az 10 karakter).'}
        </p>

        <div>
          <Textarea
            label="Gerekçe Açıklaması *"
            rows={4}
            value={reason}
            error={error || undefined}
            onChange={(event) => onReasonChange(event.target.value)}
            placeholder="Gerekçenizi detaylı olarak yazınız…"
          />
        </div>

        <div className="flex justify-end gap-2 border-t pt-3">
          <Button variant="outline" onClick={onClose}>
            Vazgeç
          </Button>
          <Button
            variant={isRejection ? 'danger' : 'primary'}
            onClick={onSubmit}
            disabled={isPending}
          >
            {isRejection ? 'Reddi Onayla' : 'Düzeltme Gönder'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
