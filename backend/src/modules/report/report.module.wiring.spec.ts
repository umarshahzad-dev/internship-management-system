import { MODULE_METADATA } from '@nestjs/common/constants'
import type { Provider } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { DataSource } from 'typeorm'
import { describe, expect, it } from 'vitest'
import { IReportRepository } from '../../application/ports/report.repository.port'
import { REPORT_WORKBOOK_GENERATOR } from '../../application/ports/report-workbook-generator.port'
import { GenerateInternshipCsvUseCase } from '../../application/use-cases/report/generate-internship-csv.use-case'
import { GetInternshipSummaryUseCase } from '../../application/use-cases/report/get-internship-summary.use-case'
import { ExportAdminReportUseCase } from '../../application/use-cases/report/export-admin-report.use-case'
import { ExcelJsReportWorkbookGenerator } from '../../infrastructure/services/exceljs-report-workbook-generator'
import { ReportRepository } from '../../infrastructure/repositories/report.repository'
import { ReportModule } from './report.module'
import { RolesGuard } from '../user/guards/roles.guard'

describe('ReportModule provider wiring', () => {
  it('resolves the repository, workbook adapter, and report application services', async () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, ReportModule) as Provider[]
    const testingModule = await Test.createTestingModule({
      providers: [
        ...providers.filter((provider) => provider !== RolesGuard),
        { provide: DataSource, useValue: {} },
      ],
    }).compile()

    expect(testingModule.get(IReportRepository)).toBeInstanceOf(ReportRepository)
    expect(testingModule.get(REPORT_WORKBOOK_GENERATOR)).toBeInstanceOf(
      ExcelJsReportWorkbookGenerator,
    )
    expect(testingModule.get(GenerateInternshipCsvUseCase)).toBeInstanceOf(
      GenerateInternshipCsvUseCase,
    )
    expect(testingModule.get(GetInternshipSummaryUseCase)).toBeInstanceOf(
      GetInternshipSummaryUseCase,
    )
    expect(testingModule.get(ExportAdminReportUseCase)).toBeInstanceOf(ExportAdminReportUseCase)

    await testingModule.close()
  })
})
