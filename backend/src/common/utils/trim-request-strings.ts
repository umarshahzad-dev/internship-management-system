const untrimmedKeys = new Set([
  'password',
  'currentPassword',
  'newPassword',
  'confirmPassword',
]);

export function trimRequestStrings(value: unknown, keyName?: string): unknown {
  if (value === null || value === undefined) return value;
  if (keyName && untrimmedKeys.has(keyName)) return value;
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value)) {
    return value.map((item) => trimRequestStrings(item, keyName));
  }
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    for (const key of Object.keys(record)) {
      record[key] = trimRequestStrings(record[key], key);
    }
    return record;
  }
  return value;
}
