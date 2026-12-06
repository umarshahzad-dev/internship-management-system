import { Injectable } from '@nestjs/common';

import { IAcademicArchiveWorkbookGenerator } from '../../application/ports/academic-archive-workbook-generator.port';
import { IAcademicRepository } from '../../application/ports/academic.repository.port';
import { safeDate } from './academic-formatters';

@Injectable()
export class AcademicArchiveExcelService {
  constructor(
    private readonly academicRepository: IAcademicRepository,
    private readonly workbookGenerator: IAcademicArchiveWorkbookGenerator,
  ) {}

  async exportArchiveExcel(
    departmentId: string,
    params: { search?: string; result?: string; termId?: string },
  ): Promise<{ buffer: Buffer; filename: string }> {
    const items = await this.academicRepository.findArchiveForExport(departmentId, {
      ...params,
      maxRows: 10000,
    });

    const buffer = await this.workbookGenerator.generate(items);
    const dateStr = safeDate(new Date()).replace(/-/g, '');
    return {
      buffer,
      filename: `staj-arsivi-${dateStr}.xlsx`,
    };
  }
}
