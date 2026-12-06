const FORMULA_TRIGGER_RE = /^[=+@\t\r]/;
const NEGATIVE_NUMBER_RE = /^-\d+(\.\d+)?$/;
const CSV_QUOTE_RE = /[,"\n\r]/;

/** Escapes CSV formula-trigger prefixes and quotes RFC 4180 special characters. */
export function escapeCsvCell(value: unknown, fallback = 'N/A'): string {
  const stringValue = value === null || value === undefined ? fallback : String(value);
  const startsWithFormulaTrigger =
    FORMULA_TRIGGER_RE.test(stringValue) ||
    (stringValue.startsWith('-') && !NEGATIVE_NUMBER_RE.test(stringValue));

  const neutralized = startsWithFormulaTrigger ? `'${stringValue}` : stringValue;
  if (CSV_QUOTE_RE.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}
