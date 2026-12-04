export function isValidTcKimlik(tc: string): boolean {
  if (!tc || typeof tc !== 'string') return false;
  const trimmed = tc.trim();
  if (!/^[1-9]\d{10}$/.test(trimmed)) return false;
  const digits = trimmed.split('').map(Number);
  const oddSum = digits[0] + digits[2] + digits[4] + digits[6] + digits[8];
  const evenSum = digits[1] + digits[3] + digits[5] + digits[7];
  const d10 = (((oddSum * 7) - evenSum) % 10 + 10) % 10;
  if (digits[9] !== d10) return false;
  const sum10 = digits.slice(0, 10).reduce((a, b) => a + b, 0);
  if (digits[10] !== sum10 % 10) return false;
  return true;
}
