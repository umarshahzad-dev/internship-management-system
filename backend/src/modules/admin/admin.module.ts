import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ReportModule } from '../report/report.module';
import { RolesGuard } from '../user/guards/roles.guard';
import { AdminController } from './admin.controller';
import { GetAdminDashboardSummaryUseCase } from '../../application/use-cases/admin/get-admin-dashboard-summary.use-case';
import { IReportRepository } from '../../application/ports/report.repository.port';
import { GenerateAdminReportUseCase } from '../../application/use-cases/admin/generate-admin-report.use-case';
import { ListAdminCompaniesUseCase } from '../../application/use-cases/company/list-admin-companies.use-case';
@Module({
  imports: [AuthModule, ReportModule],
  controllers: [AdminController],
  providers: [
    {
      provide: GetAdminDashboardSummaryUseCase,
      useFactory: (reports: IReportRepository) => new GetAdminDashboardSummaryUseCase(reports),
      inject: [IReportRepository],
    },
    GenerateAdminReportUseCase,
    ListAdminCompaniesUseCase,
    RolesGuard,
  ],
})
export class AdminModule {}
