import { MODULE_METADATA } from '@nestjs/common/constants'
import type { Provider } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { describe, expect, it } from 'vitest'
import { IReportRepository } from '../../application/ports/report.repository.port'
import { ADMIN_REPORT_WORKBOOK_GENERATOR } from '../../application/ports/admin-report-workbook-generator.port'
import { GetAdminDashboardSummaryUseCase } from '../../application/use-cases/admin/get-admin-dashboard-summary.use-case'
import { GenerateAdminReportUseCase } from '../../application/use-cases/admin/generate-admin-report.use-case'
import { ListAdminCompaniesUseCase } from '../../application/use-cases/company/list-admin-companies.use-case'
import { ExcelJsAdminReportWorkbookGenerator } from '../../infrastructure/services/exceljs-admin-report-workbook-generator'
import { AdminModule } from './admin.module'
import { RolesGuard } from '../user/guards/roles.guard'

describe('AdminModule provider wiring', () => {
  it('resolves the declared report providers and use-case factories', async () => {
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, AdminModule) as Provider[]
    const testingModule = await Test.createTestingModule({
      providers: [
        ...providers.filter((provider) => provider !== RolesGuard),
        { provide: IReportRepository, useValue: {} },
      ],
    }).compile()

    expect(testingModule.get(ADMIN_REPORT_WORKBOOK_GENERATOR)).toBeInstanceOf(
      ExcelJsAdminReportWorkbookGenerator,
    )
    expect(testingModule.get(GetAdminDashboardSummaryUseCase)).toBeInstanceOf(
      GetAdminDashboardSummaryUseCase,
    )
    expect(testingModule.get(GenerateAdminReportUseCase)).toBeInstanceOf(
      GenerateAdminReportUseCase,
    )
    expect(testingModule.get(ListAdminCompaniesUseCase)).toBeInstanceOf(
      ListAdminCompaniesUseCase,
    )

    await testingModule.close()
  })
})
