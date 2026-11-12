import { Injectable } from '@nestjs/common';

import type { IReportRepository } from '../../application/ports/report.repository.port';
import type { ReportWorkbookGeneratorPort } from '../../application/ports/report-workbook-generator.port';
import { renderReportCsv } from './report-csv-renderer';

export type ReportExportFile =
  | {
      format: 'csv';
      contentType: 'text/csv; charset=utf-8';
      filename: string;
      content: string;
    }
  | {
      format: 'xlsx';
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      filename: string;
      content: Buffer;
    };

@Injectable()
export class ReportExportService {
  constructor(
    private readonly reportRepository: IReportRepository,
    private readonly workbookGenerator: ReportWorkbookGeneratorPort,
  ) {}

  async execute(options: {
    type: string;
    format: string;
    departmentId?: string;
    termId?: string;
    status?: string;
    userRole?: string;
  }): Promise<ReportExportFile> {
    const { type, format, departmentId, termId, status, userRole } = options;
    const data = await this.reportRepository.getAdminReportData(departmentId, termId);
    let filteredInternships = data.internships;
    if (status) {
      filteredInternships = filteredInternships.filter((internship) => internship.status === status);
    }
    let filteredUsers = data.users;
    if (userRole) {
      filteredUsers = filteredUsers.filter((user) => user.role === userRole);
    }

    const timestamp = new Date().toISOString().slice(0, 10);

    if (format === 'csv' && type !== 'all') {
      return {
        format: 'csv',
        contentType: 'text/csv; charset=utf-8',
        filename: `rapor_${type}_${timestamp}.csv`,
        content: renderReportCsv(type, {
          ...data,
          internships: filteredInternships,
          users: filteredUsers,
        }),
      };
    }

    return {
      format: 'xlsx',
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      filename: `KTUN_IMAS_Rapor_${type}_${timestamp}.xlsx`,
      content: await this.workbookGenerator.generate(type, {
        ...data,
        internships: filteredInternships,
        users: filteredUsers,
      }),
    };
  }
}
