import { describe, expect, it } from 'vitest';
import { PapaParseCompanyImportCsvParser } from './papaparse-company-import-csv-parser';

describe('PapaParseCompanyImportCsvParser', () => {
  it('trims and lowercases headers and skips empty lines', () => {
    const parser = new PapaParseCompanyImportCsvParser();

    expect(
      parser.parse(' Name , TaxNumber , Şehir \nExample Ltd,1234567890,Konya\n\n'),
    ).toEqual([
      { name: 'Example Ltd', taxnumber: '1234567890', 'şehir': 'Konya' },
    ]);
  });

  it('preserves quoted separators and line breaks in cell values', () => {
    const parser = new PapaParseCompanyImportCsvParser();

    expect(
      parser.parse('name,description\n"Example, Ltd","First line\nSecond line"'),
    ).toEqual([
      { name: 'Example, Ltd', description: 'First line\nSecond line' },
    ]);
  });
});
