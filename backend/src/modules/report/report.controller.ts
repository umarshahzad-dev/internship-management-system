import { Controller, Get, Query, Req, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { Roles } from '../user/decorators/roles.decorator';
import { UserRole } from '../../domain/value-objects/role.vo';
import { GenerateInternshipCsvUseCase } from '../../application/use-cases/report/generate-internship-csv.use-case';
import { GetInternshipSummaryUseCase } from '../../application/use-cases/report/get-internship-summary.use-case';
import { ExportAdminReportUseCase } from '../../application/use-cases/report/export-admin-report.use-case';

@Controller('reports')
@UseGuards(AuthGuard, RolesGuard)
export class ReportController {
  constructor(
    private readonly generateCsvUseCase: GenerateInternshipCsvUseCase,
    private readonly getSummaryUseCase: GetInternshipSummaryUseCase,
    private readonly exportAdminReport: ExportAdminReportUseCase,
  ) {}

  @Get('summary')
  @Roles(UserRole.ADMIN)
  async summary(@Req() req: AuthenticatedRequest) {
    return this.getSummaryUseCase.execute(req.user!.role);
  }

  @Get('internships/csv')
  @Roles(UserRole.ADMIN)
  async downloadInternshipCsv(
    @Req() req: AuthenticatedRequest,
    @Res() res: Response,
    @Query('status') status?: string,
    @Query('departmentId') departmentId?: string,
  ) {
    const csvString = await this.generateCsvUseCase.execute(req.user!.role, {
      status,
      departmentId,
    });
    const timestamp = new Date().toISOString().slice(0, 10);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="staj_raporu_${timestamp}.csv"`,
    );
    res.send(csvString);
  }

  @Get('export')
  @Roles(UserRole.ADMIN)
  async exportReport(
    @Req() req: AuthenticatedRequest,
    @Res() res: Response,
    @Query('type') type = 'all',
    @Query('format') format = 'xlsx',
    @Query('departmentId') departmentId?: string,
    @Query('termId') termId?: string,
    @Query('status') status?: string,
    @Query('role') userRole?: string,
  ) {
    const file = await this.exportAdminReport.execute({
      type,
      format,
      departmentId,
      termId,
      status,
      userRole,
    });
    res.setHeader('Content-Type', file.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
    return file.format === 'csv' ? res.send(file.content) : res.end(file.content);
  }
}
