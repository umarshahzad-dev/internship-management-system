import type { AcademicArchiveListItem } from './academic.repository.port';

export const ACADEMIC_ARCHIVE_WORKBOOK_GENERATOR = Symbol(
  'ACADEMIC_ARCHIVE_WORKBOOK_GENERATOR',
);

export interface AcademicArchiveWorkbookGeneratorPort {
  generate(items: AcademicArchiveListItem[]): Promise<Buffer>;
}
