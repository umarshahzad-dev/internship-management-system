import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { Roles } from '../user/decorators/roles.decorator';
import { UserRole } from '../../domain/value-objects/role.vo';
import { GetAdminDashboardSummaryUseCase } from '../../application/use-cases/admin/get-admin-dashboard-summary.use-case';
import { GenerateAdminReportUseCase } from '../../application/use-cases/admin/generate-admin-report.use-case';
import { AdminReportQueriesUseCase } from '../../application/use-cases/admin/admin-report-queries.use-case';
import { toAdminReportFileSlug } from './admin-report-file-slug';

@Controller('admin')
@UseGuards(AuthGuard, RolesGuard)
export class AdminReportController {
  constructor(
    private readonly summary: GetAdminDashboardSummaryUseCase,
    private readonly report: GenerateAdminReportUseCase,
    private readonly reportQueries: AdminReportQueriesUseCase,
  ) {}

  @Get('historical-terms')
  @Roles(UserRole.ADMIN)
  historicalTerms() {
    return this.reportQueries.historicalTerms();
  }

  @Get('reports/current-term')
  @Roles(UserRole.ADMIN)
  async currentReport(
    @Req() req: AuthenticatedRequest,
    @Query('departmentId') departmentId: string | undefined,
    @Res() res: Response,
  ) {
    const buffer = await this.report.execute(req.user!.role, departmentId);
    const summary = await this.summary.execute(req.user!.role, departmentId);
    const scope = departmentId ? 'Bolum' : 'TumUniversite';
    const termName = toAdminReportFileSlug(summary.term?.name ?? 'Aktif-Donem');
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="KTUN_IMAS_Rapor_${scope}_${termName}.xlsx"`,
      'Content-Length': buffer.length.toString(),
    });
    res.end(buffer);
  }

  @Get('reports/historical/:termId')
  @Roles(UserRole.ADMIN)
  async historicalReport(
    @Req() req: AuthenticatedRequest,
    @Param('termId') termId: string,
    @Res() res: Response,
  ) {
    const terms = await this.reportQueries.historicalTerms();
    if (!terms.some((term) => term.id === termId)) {
      throw new NotFoundException('Historical term data was not found');
    }
    const buffer = await this.report.execute(req.user!.role, undefined, termId);
    const termName = toAdminReportFileSlug(
      terms.find((term) => term.id === termId)?.name ?? 'Arsiv',
    );
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="KTUN_IMAS_Rapor_Arsiv_${termName}.xlsx"`,
      'Content-Length': buffer.length.toString(),
    });
    res.end(buffer);
  }
}
