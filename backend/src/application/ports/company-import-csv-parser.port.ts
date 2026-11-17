export type CompanyImportCsvRow = Record<string, string>;

export abstract class ICompanyImportCsvParser {
  abstract parse(csvContent: string): CompanyImportCsvRow[];
}
