export type UserImportCsvRow = Record<string, string>;

export abstract class IUserImportCsvParser {
  abstract parse(csvContent: string): UserImportCsvRow[];
}
