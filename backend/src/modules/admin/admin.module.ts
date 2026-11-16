import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ReportModule } from '../report/report.module';
import { RolesGuard } from '../user/guards/roles.guard';
import { AdminController } from './admin.controller';
import { AdminReportController } from './admin-report.controller';
import { GetAdminDashboardSummaryUseCase } from '../../application/use-cases/admin/get-admin-dashboard-summary.use-case';
import { IReportRepository } from '../../application/ports/report.repository.port';
import {
  ADMIN_REPORT_WORKBOOK_GENERATOR,
  type AdminReportWorkbookGeneratorPort,
} from '../../application/ports/admin-report-workbook-generator.port';
import { GenerateAdminReportUseCase } from '../../application/use-cases/admin/generate-admin-report.use-case';
import { AdminReportQueriesUseCase } from '../../application/use-cases/admin/admin-report-queries.use-case';
import { ListAdminCompaniesUseCase } from '../../application/use-cases/company/list-admin-companies.use-case';
import { ExcelJsAdminReportWorkbookGenerator } from '../../infrastructure/services/exceljs-admin-report-workbook-generator';
@Module({
  imports: [AuthModule, ReportModule],
  controllers: [AdminController, AdminReportController],
  providers: [
    {
      provide: AdminReportQueriesUseCase,
      useFactory: (reports: IReportRepository) => new AdminReportQueriesUseCase(reports),
      inject: [IReportRepository],
    },
    {
      provide: GetAdminDashboardSummaryUseCase,
      useFactory: (reports: IReportRepository) => new GetAdminDashboardSummaryUseCase(reports),
      inject: [IReportRepository],
    },
    {
      provide: ADMIN_REPORT_WORKBOOK_GENERATOR,
      useClass: ExcelJsAdminReportWorkbookGenerator,
    },
    {
      provide: GenerateAdminReportUseCase,
      useFactory: (
        reports: IReportRepository,
        workbookGenerator: AdminReportWorkbookGeneratorPort,
      ) => new GenerateAdminReportUseCase(reports, workbookGenerator),
      inject: [IReportRepository, ADMIN_REPORT_WORKBOOK_GENERATOR],
    },
    {
      provide: ListAdminCompaniesUseCase,
      useFactory: (reports: IReportRepository) => new ListAdminCompaniesUseCase(reports),
      inject: [IReportRepository],
    },
    RolesGuard,
  ],
})
export class AdminModule {}
