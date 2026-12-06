import { describe, expect, it } from 'vitest';
import { escapeCsvCell } from './csv-escape';

describe('escapeCsvCell', () => {
  it('prefixes spreadsheet formula triggers with a single quote', () => {
    expect(escapeCsvCell('=1+1')).toBe("'=1+1");
    expect(escapeCsvCell('+cmd|"/C calc"!A0')).toBe('"\'+cmd|""/C calc""!A0"');
    expect(escapeCsvCell('@SUM(1+1)')).toBe("'@SUM(1+1)");
    expect(escapeCsvCell('\t=2+2')).toBe("'\t=2+2");
    expect(escapeCsvCell('\r=2+2')).toBe('"\'\r=2+2"');
    expect(escapeCsvCell('-cmd')).toBe("'-cmd");
    expect(escapeCsvCell('-1+2')).toBe("'-1+2");
  });

  it('preserves negative numbers while still quoting commas, quotes, and newlines', () => {
    expect(escapeCsvCell('-42')).toBe('-42');
    expect(escapeCsvCell('-3.14')).toBe('-3.14');
    expect(escapeCsvCell('Ada, "A"\nLovelace')).toBe('"Ada, ""A""\nLovelace"');
    expect(escapeCsvCell('=HYPERLINK("https://evil.test","click")')).toBe(
      '"\'=HYPERLINK(""https://evil.test"",""click"")"',
    );
  });

  it('uses fallback only for null and undefined', () => {
    expect(escapeCsvCell(null)).toBe('N/A');
    expect(escapeCsvCell(undefined)).toBe('N/A');
    expect(escapeCsvCell(0)).toBe('0');
  });
});
