import { DomainException } from '../../../common/exceptions/domain.exception';
import type { IReportRepository } from '../../ports/report.repository.port';
import { IReportWorkbookGenerator } from '../../ports/report-workbook-generator.port';
import { renderReportCsv } from './render-admin-report-csv';

const SUPPORTED_EXPORT_TYPES = new Set(['all', 'internships', 'users', 'companies']);
const SUPPORTED_EXPORT_FORMATS = new Set(['csv', 'xlsx']);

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

export class ExportAdminReportUseCase {
  constructor(
    private readonly reportRepository: IReportRepository,
    private readonly workbookGenerator: IReportWorkbookGenerator,
  ) {}

  async execute(options: {
    type: string;
    format: string;
    departmentId?: string;
    termId?: string;
    status?: string;
    userRole?: string;
  }): Promise<ReportExportFile> {
    const type = options.type.trim().toLowerCase();
    const format = options.format.trim().toLowerCase();
    const { departmentId, termId, status, userRole } = options;

    if (!SUPPORTED_EXPORT_TYPES.has(type)) {
      throw new DomainException(
        'VALIDATION_ERROR',
        `Unsupported report type "${options.type}". Allowed types: all, internships, users, companies.`,
      );
    }

    if (!SUPPORTED_EXPORT_FORMATS.has(format)) {
      throw new DomainException(
        'VALIDATION_ERROR',
        `Unsupported export format "${options.format}". Allowed formats: csv, xlsx.`,
      );
    }

    if (format === 'csv' && type === 'all') {
      throw new DomainException(
        'VALIDATION_ERROR',
        'Combined multi-entity reports ("all") cannot be exported as CSV; use format=xlsx or select a single report type.',
      );
    }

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

    if (format === 'csv') {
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
