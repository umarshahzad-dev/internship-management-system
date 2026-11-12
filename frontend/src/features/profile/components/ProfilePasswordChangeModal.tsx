import { Button, Input, Modal } from '../../../components/ui'

type ProfilePasswordChangeModalProps = {
  open: boolean
  currentPassword: string
  newPassword: string
  confirmPassword: string
  error: string | null
  isChanging: boolean
  onCurrentPasswordChange: (value: string) => void
  onNewPasswordChange: (value: string) => void
  onConfirmPasswordChange: (value: string) => void
  onClose: () => void
  onSubmit: (event: React.FormEvent) => void
}

export function ProfilePasswordChangeModal({
  open,
  currentPassword,
  newPassword,
  confirmPassword,
  error,
  isChanging,
  onCurrentPasswordChange,
  onNewPasswordChange,
  onConfirmPasswordChange,
  onClose,
  onSubmit,
}: ProfilePasswordChangeModalProps) {
  return (
    <Modal open={open} onClose={onClose} title="Şifre Değiştirme">
      <form onSubmit={onSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-red/10 border border-red/20 rounded text-xs text-red">
            {error}
          </div>
        )}

        <Input
          label="Mevcut Şifre"
          type="password"
          id="current-password-input"
          value={currentPassword}
          onChange={(event) => onCurrentPasswordChange(event.target.value)}
          required
        />

        <Input
          label="Yeni Şifre"
          type="password"
          id="new-password-input"
          value={newPassword}
          onChange={(event) => onNewPasswordChange(event.target.value)}
          helperText="En az 8 karakter; büyük harf, küçük harf ve rakam içermelidir."
          required
        />

        <Input
          label="Yeni Şifre (Tekrar)"
          type="password"
          id="confirm-password-input"
          value={confirmPassword}
          onChange={(event) => onConfirmPasswordChange(event.target.value)}
          error={
            confirmPassword && newPassword !== confirmPassword
              ? 'Şifreler birbiriyle eşleşmiyor'
              : undefined
          }
          required
        />

        <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
          <Button type="button" variant="outline" onClick={onClose}>
            Vazgeç
          </Button>
          <Button
            type="submit"
            id="submit-password-btn"
            loading={isChanging}
            disabled={
              !currentPassword ||
              !newPassword ||
              newPassword !== confirmPassword ||
              isChanging
            }
          >
            Şifreyi Güncelle
          </Button>
        </div>
      </form>
    </Modal>
  )
}
