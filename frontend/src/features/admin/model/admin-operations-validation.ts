export type AdminOperationsMode = 'users' | 'departments'
export type AdminOperationsModal = 'create' | 'edit' | 'import' | null

export function getAdminOperationRequiredFields(
  mode: AdminOperationsMode,
  role: string,
  modal: AdminOperationsModal,
): string[] {
  const isUsers = mode === 'users'

  return isUsers
    ? [
        'firstName',
        'lastName',
        'email',
        ...(role !== 'ADMIN' ? ['departmentId'] : []),
        ...(role === 'STUDENT' ? ['studentNumber'] : []),
        ...(role === 'STUDENT' && modal === 'create' ? ['tcKimlik'] : []),
      ]
    : ['name', 'facultyName']
}

export function validateTurkishIdentityNumber(value: unknown): string | null {
  const identityNumber = String(value).trim()
  if (!/^[1-9]\d{10}$/.test(identityNumber)) {
    return 'Geçersiz T.C. Kimlik No (11 haneli olmalıdır)'
  }

  const digits = identityNumber.split('').map(Number)
  const oddSum = digits[0] + digits[2] + digits[4] + digits[6] + digits[8]
  const evenSum = digits[1] + digits[3] + digits[5] + digits[7]
  const tenthDigit = (((oddSum * 7) - evenSum) % 10 + 10) % 10
  const firstTenSum = digits.slice(0, 10).reduce((sum, digit) => sum + digit, 0)

  if (digits[9] !== tenthDigit || digits[10] !== firstTenSum % 10) {
    return 'Geçersiz T.C. Kimlik Numarası (Algoritma doğrulaması başarısız)'
  }

  return null
}
