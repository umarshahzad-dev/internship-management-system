import type { AcademicArchiveListItem } from './academic.repository.port';

export abstract class IAcademicArchiveWorkbookGenerator {
  abstract generate(items: AcademicArchiveListItem[]): Promise<Buffer>;
}

export type AcademicArchiveWorkbookGeneratorPort = IAcademicArchiveWorkbookGenerator;
