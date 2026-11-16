import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { UserModule } from '../user/user.module';
import { GenerateInternshipCsvUseCase } from '../../application/use-cases/report/generate-internship-csv.use-case';
import { GetInternshipSummaryUseCase } from '../../application/use-cases/report/get-internship-summary.use-case';
import { ExportAdminReportUseCase } from '../../application/use-cases/report/export-admin-report.use-case';
import { IReportRepository } from '../../application/ports/report.repository.port';
import {
  REPORT_WORKBOOK_GENERATOR,
  type ReportWorkbookGeneratorPort,
} from '../../application/ports/report-workbook-generator.port';
import { ReportRepository } from '../../infrastructure/repositories/report.repository';
import { ExcelJsReportWorkbookGenerator } from '../../infrastructure/services/exceljs-report-workbook-generator';
import { RolesGuard } from '../user/guards/roles.guard';
import { ReportController } from './report.controller';

@Module({
  imports: [AuthModule, UserModule],
  controllers: [ReportController],
  providers: [
    { provide: IReportRepository, useClass: ReportRepository },
    {
      provide: GenerateInternshipCsvUseCase,
      useFactory: (repository: IReportRepository) => new GenerateInternshipCsvUseCase(repository),
      inject: [IReportRepository],
    },
    {
      provide: GetInternshipSummaryUseCase,
      useFactory: (repository: IReportRepository) => new GetInternshipSummaryUseCase(repository),
      inject: [IReportRepository],
    },
    {
      provide: REPORT_WORKBOOK_GENERATOR,
      useClass: ExcelJsReportWorkbookGenerator,
    },
    {
      provide: ExportAdminReportUseCase,
      useFactory: (repository: IReportRepository, workbookGenerator: ReportWorkbookGeneratorPort) =>
        new ExportAdminReportUseCase(repository, workbookGenerator),
      inject: [IReportRepository, REPORT_WORKBOOK_GENERATOR],
    },
    RolesGuard,
  ],
  exports: [IReportRepository],
})
export class ReportModule {}
