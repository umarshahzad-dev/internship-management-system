import { Inject, Injectable } from '@nestjs/common';

import {
  ACADEMIC_ARCHIVE_WORKBOOK_GENERATOR,
  type AcademicArchiveWorkbookGeneratorPort,
} from '../../application/ports/academic-archive-workbook-generator.port';
import { IAcademicRepository } from '../../application/ports/academic.repository.port';
import { safeDate } from './academic-formatters';

@Injectable()
export class AcademicArchiveExcelService {
  constructor(
    private readonly academicRepository: IAcademicRepository,
    @Inject(ACADEMIC_ARCHIVE_WORKBOOK_GENERATOR)
    private readonly workbookGenerator: AcademicArchiveWorkbookGeneratorPort,
  ) {}

  async exportArchiveExcel(
    departmentId: string,
    params: { search?: string; result?: string; termId?: string },
  ): Promise<{ buffer: Buffer; filename: string }> {
    const result = await this.academicRepository.findArchive(departmentId, {
      ...params,
      page: 1,
      limit: 10000,
    });

    const buffer = await this.workbookGenerator.generate(result.items);
    const dateStr = safeDate(new Date()).replace(/-/g, '');
    return {
      buffer,
      filename: `staj-arsivi-${dateStr}.xlsx`,
    };
  }
}
